SHELL := /bin/zsh

.PHONY: help frontend backend stop-frontend stop-backend status

help:
	@echo "Available targets:"
	@echo "  make frontend  Run the frontend app"
	@echo "  make backend   Run the backend app"
	@echo "  make stop-frontend  Stop the frontend dev server on port 5173"
	@echo "  make stop-backend   Stop the backend dev server on port 8000"
	@echo "  make status    Show processes listening on the dev ports"

frontend:
	$(MAKE) -C frontend frontend

backend:
	$(MAKE) -C backend backend

stop-frontend:
	$(MAKE) -C frontend stop

stop-backend:
	$(MAKE) -C backend stop

status:
	@echo "Frontend port 5173:"
	@lsof -nP -iTCP:5173 -sTCP:LISTEN || true
	@echo "Backend port 8000:"
	@lsof -nP -iTCP:8000 -sTCP:LISTEN || true
