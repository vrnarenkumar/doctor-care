SHELL := /bin/zsh

NPM ?= npm
HOST ?= 0.0.0.0
PORT ?= 5173

.PHONY: help install run frontend stop clean

help:
	@echo "Available targets:"
	@echo "  make run      Install npm dependencies and start the Vite dev server"
	@echo "  make install  Install frontend dependencies"
	@echo "  make stop     Stop the frontend dev server running on port $(PORT)"
	@echo "  make clean    Remove node_modules and build output"

install:
	@command -v $(NPM) >/dev/null 2>&1 || { echo "npm is required. Install Node.js 18+ first."; exit 1; }
	$(NPM) install

run: install
	$(NPM) run dev -- --host $(HOST) --port $(PORT)

frontend: run

stop:
	@pids=$$(lsof -tiTCP:$(PORT) -sTCP:LISTEN | paste -sd ' ' -); \
	if [[ -n "$$pids" ]]; then \
		kill $$=pids; \
		echo "Stopped frontend process(es): $$pids"; \
	else \
		echo "No frontend process listening on port $(PORT)"; \
	fi

clean:
	rm -rf node_modules dist

