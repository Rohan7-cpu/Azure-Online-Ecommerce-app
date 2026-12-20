## Summary
<!-- Describe what this PR changes and which phase/issue it addresses -->

## Branching Checklist (Git Flow)
- [ ] Branched from `develop` (or `main` for `hotfix/*`)
- [ ] Targets `develop` for features or `main` for `release/*` / `hotfix/*`
- [ ] No secrets, `.env` files, or `.tfstate` files committed

## Verification
- [ ] Backend unit tests pass (`npm test` in `backend/`)
- [ ] Frontend unit tests / build pass (`npm test` & `npm run build` in `frontend/`)
- [ ] Docker images build and pass Trivy scan locally (if applicable)
- [ ] Kubernetes / Terraform changes reviewed (`terraform fmt` / `kubectl diff`)

## Security & Cost Impact
- [ ] Least-privilege RBAC / Key Vault references preserved
- [ ] No unintended AKS node scaling or high-cost SKU changes
