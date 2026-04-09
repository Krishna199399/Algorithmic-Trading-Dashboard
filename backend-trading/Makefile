.PHONY: build run test proto clean deps install

# Build the application
build:
	@echo "Building trading engine..."
	go build -o bin/trading-engine cmd/server/main.go

# Run the application
run:
	@echo "Running trading engine..."
	go run cmd/server/main.go

# Run tests
test:
	@echo "Running tests..."
	go test -v ./...

# Run tests with coverage
test-coverage:
	@echo "Running tests with coverage..."
	go test -cover ./...

# Run benchmarks
bench:
	@echo "Running benchmarks..."
	go test -bench=. ./pkg/indicators

# Generate protobuf code
proto:
	@echo "Generating protobuf code..."
	protoc --go_out=. --go-grpc_out=. proto/trading.proto

# Install dependencies
deps:
	@echo "Installing dependencies..."
	go mod download
	go mod tidy

# Install tools
install:
	@echo "Installing tools..."
	go install google.golang.org/protobuf/cmd/protoc-gen-go@latest
	go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest

# Clean build artifacts
clean:
	@echo "Cleaning..."
	rm -rf bin/
	go clean

# Format code
fmt:
	@echo "Formatting code..."
	go fmt ./...

# Lint code
lint:
	@echo "Linting code..."
	golangci-lint run

# Run in development mode
dev:
	@echo "Running in development mode..."
	air

# Docker build
docker-build:
	@echo "Building Docker image..."
	docker build -t algotrading-engine:latest .

# Docker run
docker-run:
	@echo "Running Docker container..."
	docker run -p 50051:50051 algotrading-engine:latest

# Help
help:
	@echo "Available commands:"
	@echo "  make build          - Build the application"
	@echo "  make run            - Run the application"
	@echo "  make test           - Run tests"
	@echo "  make test-coverage  - Run tests with coverage"
	@echo "  make bench          - Run benchmarks"
	@echo "  make proto          - Generate protobuf code"
	@echo "  make deps           - Install dependencies"
	@echo "  make install        - Install tools"
	@echo "  make clean          - Clean build artifacts"
	@echo "  make fmt            - Format code"
	@echo "  make lint           - Lint code"
	@echo "  make docker-build   - Build Docker image"
	@echo "  make docker-run     - Run Docker container"
