SHELL := /bin/zsh

PYTHON ?= python3
VENV ?= .venv
PIP := $(VENV)/bin/pip
UVICORN := $(VENV)/bin/uvicorn
APP_MODULE ?= app.main:app
HOST ?= 127.0.0.1
PORT ?= 8000
DEPS_STAMP := $(VENV)/.deps-installed

.PHONY: help venv install run backend stop clean

help:
	@echo "Available targets:"
	@echo "  make run      Create .venv, install requirements, and start the FastAPI server"
	@echo "  make install  Create .venv and install Python dependencies"
	@echo "  make stop     Stop the FastAPI server running on port $(PORT)"
	@echo "  make clean    Remove the virtual environment and compiled Python artifacts"

venv: $(VENV)/bin/python

$(VENV)/bin/python:
	$(PYTHON) -m venv $(VENV)

$(DEPS_STAMP): requirements.txt | $(VENV)/bin/python
	$(PIP) install --upgrade pip
	$(PIP) install -r requirements.txt
	touch $(DEPS_STAMP)

install: $(DEPS_STAMP)

run: install
	$(UVICORN) $(APP_MODULE) --reload --reload-dir app --reload-include '*.py' --reload-exclude '.venv/**' --host $(HOST) --port $(PORT)

backend: run

stop:
	@pids=$$(lsof -tiTCP:$(PORT) -sTCP:LISTEN | paste -sd ' ' -); \
	if [[ -n "$$pids" ]]; then \
		kill $$pids; \
		echo "Stopped backend process(es): $$pids"; \
	else \
		echo "No backend process listening on port $(PORT)"; \
	fi

clean:
	rm -rf $(VENV)
	find app -type d -name '__pycache__' -prune -exec rm -rf {} +
	find app -type f -name '*.pyc' -delete
