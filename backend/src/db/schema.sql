-- ============================================================================
-- CloudMart E-Commerce Platform - Database Schema (Azure SQL Database)
-- Dialect: T-SQL / Azure SQL Database / SQL Server 2022
-- Safe to re-run (idempotent table & seed guards).
-- ============================================================================

IF OBJECT_ID('dbo.Products', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Products (
        ProductID NVARCHAR(50) PRIMARY KEY,
        SKU NVARCHAR(50) NOT NULL UNIQUE,
        Name NVARCHAR(200) NOT NULL,
        Category NVARCHAR(100) NOT NULL,
        Price DECIMAL(10, 2) NOT NULL CHECK (Price >= 0),
        Stock INT NOT NULL DEFAULT 0 CHECK (Stock >= 0),
        Rating DECIMAL(3, 2) NOT NULL DEFAULT 4.50,
        ImageURL NVARCHAR(500) NULL,
        Description NVARCHAR(1000) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;

IF OBJECT_ID('dbo.Orders', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Orders (
        OrderID NVARCHAR(30) PRIMARY KEY,
        SessionID NVARCHAR(100) NOT NULL,
        CustomerName NVARCHAR(150) NOT NULL,
        CustomerEmail NVARCHAR(255) NOT NULL,
        Status NVARCHAR(30) NOT NULL DEFAULT 'CONFIRMED',
        Subtotal DECIMAL(10, 2) NOT NULL,
        Shipping DECIMAL(10, 2) NOT NULL,
        Tax DECIMAL(10, 2) NOT NULL,
        Total DECIMAL(10, 2) NOT NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT CK_Orders_Status CHECK (Status IN ('CONFIRMED', 'CANCELLED', 'SHIPPED'))
    );
END;

IF OBJECT_ID('dbo.OrderItems', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.OrderItems (
        OrderItemID INT IDENTITY(1,1) PRIMARY KEY,
        OrderID NVARCHAR(30) NOT NULL,
        ProductID NVARCHAR(50) NOT NULL,
        ProductName NVARCHAR(200) NOT NULL,
        UnitPrice DECIMAL(10, 2) NOT NULL,
        Quantity INT NOT NULL CHECK (Quantity > 0),
        LineTotal DECIMAL(10, 2) NOT NULL,
        CONSTRAINT FK_OrderItems_Orders FOREIGN KEY (OrderID) REFERENCES dbo.Orders(OrderID),
        CONSTRAINT FK_OrderItems_Products FOREIGN KEY (ProductID) REFERENCES dbo.Products(ProductID)
    );
END;

-- Seed initial catalog if empty
IF NOT EXISTS (SELECT 1 FROM dbo.Products)
BEGIN
    INSERT INTO dbo.Products (ProductID, SKU, Name, Category, Price, Stock, Rating, ImageURL, Description) VALUES
    ('prod-101', 'CM-HEAD-001', 'AeroSound Wireless Headphones', 'Electronics', 149.99, 28, 4.80, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80', 'Active noise-cancelling over-ear headphones with 40-hour battery life and spatial audio.'),
    ('prod-102', 'CM-KEYB-002', 'TactilePro Mechanical Keyboard', 'Electronics', 119.50, 19, 4.70, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80', 'Compact 75% hot-swappable mechanical keyboard with PBT keycaps and USB-C connectivity.'),
    ('prod-103', 'CM-WATCH-003', 'PulseFit Smart Watch', 'Wearables', 199.00, 15, 4.60, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80', 'AMOLED fitness tracker with GPS, heart-rate variability monitoring, and 10-day battery.'),
    ('prod-104', 'CM-BAG-004', 'Nomad Commuter Backpack', 'Accessories', 79.99, 42, 4.90, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80', 'Water-resistant 24L laptop backpack designed for daily engineering commutes and travel.'),
    ('prod-105', 'CM-LAMP-005', 'LumenDesk LED Monitor Bar', 'Home Office', 59.99, 33, 4.50, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&q=80', 'Glare-free asymmetric desk lighting with stepless color temperature dimming.'),
    ('prod-106', 'CM-MUG-006', 'ThermoCraft Insulated Tumbler', 'Lifestyle', 34.50, 60, 4.70, 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600&q=80', 'Double-wall stainless steel 20oz tumbler keeping beverages hot for 8 hours.');
END;

-- Performance indexes
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Products_Category' AND object_id = OBJECT_ID('dbo.Products'))
    CREATE NONCLUSTERED INDEX IX_Products_Category ON dbo.Products(Category) WHERE IsActive = 1;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Orders_CreatedAt' AND object_id = OBJECT_ID('dbo.Orders'))
    CREATE NONCLUSTERED INDEX IX_Orders_CreatedAt ON dbo.Orders(CreatedAt DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_OrderItems_OrderID' AND object_id = OBJECT_ID('dbo.OrderItems'))
    CREATE NONCLUSTERED INDEX IX_OrderItems_OrderID ON dbo.OrderItems(OrderID);
