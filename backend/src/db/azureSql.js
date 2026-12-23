/**
 * Azure SQL Database client wrapper (using `mssql` driver with TLS encryption).
 * Activates automatically when AZURE_SQL_SERVER and AZURE_SQL_PASSWORD are provided.
 * Falls back cleanly to in-memory seed mode for unit tests and offline local dev.
 */
function mapProductRow(row) {
  return {
    id: row.ProductID,
    sku: row.SKU,
    name: row.Name,
    category: row.Category,
    price: Number(row.Price),
    stock: Number(row.Stock),
    rating: Number(row.Rating),
    imageUrl: row.ImageURL,
    description: row.Description
  };
}

function createAzureSqlClient(config) {
  const enabled = Boolean(config.sqlServer && config.sqlDatabase && config.sqlUser && config.sqlPassword);
  let poolPromise = null;
  let sqlLib = null;

  function getSql() {
    if (!sqlLib) {
      sqlLib = require('mssql');
    }
    return sqlLib;
  }

  async function getPool() {
    if (!enabled) {
      return null;
    }
    if (!poolPromise) {
      const sql = getSql();
      poolPromise = sql
        .connect({
          user: config.sqlUser,
          password: config.sqlPassword,
          server: config.sqlServer,
          port: config.sqlPort,
          database: config.sqlDatabase,
          pool: {
            max: 10,
            min: 0,
            idleTimeoutMillis: 30000
          },
          options: {
            encrypt: config.sqlEncrypt,
            trustServerCertificate: !config.sqlEncrypt
          }
        })
        .catch((err) => {
          poolPromise = null;
          throw err;
        });
    }
    return poolPromise;
  }

  return {
    enabled,

    async ping() {
      if (!enabled) {
        return { mode: 'in-memory', status: 'local-fallback' };
      }
      try {
        const pool = await getPool();
        await pool.request().query('SELECT 1 AS ok');
        return { mode: 'azure-sql', status: 'connected', server: config.sqlServer, database: config.sqlDatabase };
      } catch (err) {
        return { mode: 'azure-sql', status: 'error', error: err.message };
      }
    },

    async listProducts({ category, search } = {}) {
      const sql = getSql();
      const pool = await getPool();
      const req = pool.request();
      let query = 'SELECT ProductID, SKU, Name, Category, Price, Stock, Rating, ImageURL, Description FROM dbo.Products WHERE IsActive = 1';

      if (category && category.toLowerCase() !== 'all') {
        req.input('category', sql.NVarChar(100), category);
        query += ' AND LOWER(Category) = LOWER(@category)';
      }

      if (search && search.trim()) {
        req.input('search', sql.NVarChar(200), `%${search.trim()}%`);
        query += ' AND (Name LIKE @search OR Description LIKE @search OR SKU LIKE @search)';
      }

      query += ' ORDER BY Name ASC';
      const result = await req.query(query);
      return result.recordset.map(mapProductRow);
    },

    async getCategories() {
      const pool = await getPool();
      const result = await pool.request().query(
        'SELECT DISTINCT Category FROM dbo.Products WHERE IsActive = 1 ORDER BY Category ASC'
      );
      return result.recordset.map((r) => r.Category);
    },

    async getProductById(id) {
      const sql = getSql();
      const pool = await getPool();
      const result = await pool
        .request()
        .input('id', sql.NVarChar(50), id)
        .query('SELECT ProductID, SKU, Name, Category, Price, Stock, Rating, ImageURL, Description FROM dbo.Products WHERE ProductID = @id AND IsActive = 1');
      return result.recordset[0] ? mapProductRow(result.recordset[0]) : null;
    },

    async saveOrderTransactional(order, sessionId) {
      const sql = getSql();
      const pool = await getPool();
      const tx = new sql.Transaction(pool);
      await tx.begin();

      try {
        // Reserve stock safely with UPDLOCK + ROWLOCK to eliminate overselling race conditions
        for (const item of order.items) {
          const check = await new sql.Request(tx)
            .input('productId', sql.NVarChar(50), item.productId)
            .query('SELECT Name, Stock FROM dbo.Products WITH (UPDLOCK, ROWLOCK) WHERE ProductID = @productId');

          if (!check.recordset[0]) {
            throw new Error(`Product not found: ${item.productId}`);
          }
          if (check.recordset[0].Stock < item.quantity) {
            throw new Error(`Insufficient stock for ${check.recordset[0].Name}`);
          }

          await new sql.Request(tx)
            .input('productId', sql.NVarChar(50), item.productId)
            .input('qty', sql.Int, item.quantity)
            .query('UPDATE dbo.Products SET Stock = Stock - @qty, UpdatedAt = SYSUTCDATETIME() WHERE ProductID = @productId');
        }

        await new sql.Request(tx)
          .input('orderId', sql.NVarChar(30), order.orderId)
          .input('sessionId', sql.NVarChar(100), sessionId)
          .input('name', sql.NVarChar(150), order.customer.name)
          .input('email', sql.NVarChar(255), order.customer.email)
          .input('status', sql.NVarChar(30), order.status)
          .input('subtotal', sql.Decimal(10, 2), order.subtotal)
          .input('shipping', sql.Decimal(10, 2), order.shipping)
          .input('tax', sql.Decimal(10, 2), order.tax)
          .input('total', sql.Decimal(10, 2), order.total)
          .query(`
            INSERT INTO dbo.Orders (OrderID, SessionID, CustomerName, CustomerEmail, Status, Subtotal, Shipping, Tax, Total)
            VALUES (@orderId, @sessionId, @name, @email, @status, @subtotal, @shipping, @tax, @total)
          `);

        for (const item of order.items) {
          await new sql.Request(tx)
            .input('orderId', sql.NVarChar(30), order.orderId)
            .input('productId', sql.NVarChar(50), item.productId)
            .input('productName', sql.NVarChar(200), item.name)
            .input('unitPrice', sql.Decimal(10, 2), item.unitPrice)
            .input('quantity', sql.Int, item.quantity)
            .input('lineTotal', sql.Decimal(10, 2), item.lineTotal)
            .query(`
              INSERT INTO dbo.OrderItems (OrderID, ProductID, ProductName, UnitPrice, Quantity, LineTotal)
              VALUES (@orderId, @productId, @productName, @unitPrice, @quantity, @lineTotal)
            `);
        }

        await tx.commit();
        return order;
      } catch (err) {
        await tx.rollback();
        throw err;
      }
    },

    async listOrders() {
      const pool = await getPool();
      const result = await pool.request().query(
        'SELECT TOP 50 OrderID, CustomerName, CustomerEmail, Status, Subtotal, Shipping, Tax, Total, CreatedAt FROM dbo.Orders ORDER BY CreatedAt DESC'
      );
      return result.recordset.map((r) => ({
        orderId: r.OrderID,
        status: r.Status,
        customer: { name: r.CustomerName, email: r.CustomerEmail },
        subtotal: Number(r.Subtotal),
        shipping: Number(r.Shipping),
        tax: Number(r.Tax),
        total: Number(r.Total),
        createdAt: r.CreatedAt
      }));
    },

    async close() {
      if (poolPromise) {
        const pool = await poolPromise;
        await pool.close();
        poolPromise = null;
      }
    }
  };
}

module.exports = { createAzureSqlClient, mapProductRow };
