#!/bin/bash

set -e

echo "🚀 Setting up AlgoTrading Golang Engine..."

# Check if Go is installed
if ! command -v go &> /dev/null; then
    echo "❌ Go is not installed. Please install Go 1.21 or higher."
    echo "Visit: https://go.dev/dl/"
    exit 1
fi

echo "✅ Go version: $(go version)"

# Check if protoc is installed
if ! command -v protoc &> /dev/null; then
    echo "⚠️  protoc is not installed. Installing..."
    
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        brew install protobuf
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        sudo apt-get update
        sudo apt-get install -y protobuf-compiler
    else
        echo "❌ Please install protoc manually: https://grpc.io/docs/protoc-installation/"
        exit 1
    fi
fi

echo "✅ protoc version: $(protoc --version)"

# Install Go protobuf plugins
echo "📦 Installing Go protobuf plugins..."
go install google.golang.org/protobuf/cmd/protoc-gen-go@latest
go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest

# Download dependencies
echo "📦 Downloading Go dependencies..."
go mod download
go mod tidy

# Generate protobuf code
echo "🔨 Generating protobuf code..."
make proto

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env
    echo "✅ .env file created. Please update it with your configuration."
fi

# Build the application
echo "🔨 Building application..."
make build

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env file with your database credentials"
echo "2. Ensure PostgreSQL is running on localhost:5432"
echo "3. Ensure Redis is running on localhost:6379"
echo "4. Run: make run"
echo ""
echo "For more information, see README.md"
