# Build stage
FROM golang:1.21-alpine AS builder

# Install build dependencies
RUN apk add --no-cache git make

WORKDIR /app

# Copy everything
COPY . .

# Download dependencies
RUN go mod download

# Build application (proto files should already be generated)
RUN CGO_ENABLED=0 GOOS=linux go build -o trading-engine cmd/server/main.go

# Runtime stage
FROM alpine:latest

RUN apk --no-cache add ca-certificates tzdata

WORKDIR /root/

# Copy binary and config
COPY --from=builder /app/trading-engine .
COPY --from=builder /app/config ./config

# Expose gRPC port
EXPOSE 50051

CMD ["./trading-engine"]
