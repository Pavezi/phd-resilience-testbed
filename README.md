# Distributed Systems Resilience Testbed

This repository contains a demonstration testbed built to simulate partial failures, latency injection, and recovery mechanisms in a distributed microservices environment. It serves as a technical portfolio demonstrating practical expertise in **Resilience (Circuit Breakers, DLQs, EDA)** and **Observability (OpenTelemetry, Prometheus)**.

## 🎯 The Concept: Chaos & Recovery

In systems research and mission-critical enterprise environments, assuming the network is reliable is a fallacy. This testbed does not aim to show a perfect "green" dashboard; instead, it intentionally injects failures to demonstrate how the architecture reacts, protects itself, and recovers without cascading failures.

## 🏗️ Architecture & Topology

The environment is orchestrated via Docker Compose and consists of the following stack:

```mermaid
graph TD
    %% External Nodes
    LoadGen["Load Generator (k6)"] -->|"Simulates Traffic"| Gateway["API Gateway"]
    
    %% Application Core
    Gateway -->|"HTTP"| SvcA["Service A: Producer (Node.js/TS)"]
    
    subgraph "Resilience Core"
        SvcA -->|"Publishes (AMQP)"| Broker["Message Broker (RabbitMQ)"]
        Broker -->|"Consumes (AMQP)"| SvcB["Service B: Consumer (Node.js/TS)"]
        
        %% Failure Mechanisms
        SvcB -.->|"Chaos Injection (Fails 30% or 5s Latency)"| ErrorState(("Simulated Failure"))
        
        %% Resilience Mechanisms
        Broker -->|"Rejections/Retries"| DLQ[("Dead Letter Queue (DLQ)")]
        SvcA -.->|"Fallback/Circuit Breaker"| FallbackState(("Returns HTTP 503 (degraded)"))
    end

    %% Observability Stack
    subgraph "Observability Stack"
        SvcA -.->|"OTLP (gRPC)"| OTel["OpenTelemetry Collector"]
        SvcB -.->|"OTLP (gRPC)"| OTel
        
        OTel -->|"Metrics (Scrape)"| Prom[("Prometheus")]
        OTel -->|"Traces (Push)"| Jaeger[("Jaeger)")]
        
        Prom --> Grafana["Grafana"]
        Jaeger --> Grafana
    end
```

### Key Components

1. **Service A (Producer):** A Node.js/Express API. It uses the `opossum` library to implement the **Circuit Breaker** pattern. If the downstream system fails repeatedly, the circuit opens, failing-fast and preventing cascading failures.
2. **Service B (Consumer):** A Node.js worker consuming from RabbitMQ. It contains a **Chaos Engineering** middleware that intentionally fails ~30% of requests or introduces 5-second latency to 10% of requests.
3. **RabbitMQ (Broker):** Configured with **Dead Letter Exchanges (DLX)** to safely route messages that Service B fails to process into a DLQ.
4. **Observability Stack:** Both services are auto-instrumented with **OpenTelemetry**. Metrics and distributed traces are routed to an OTel Collector, stored in Prometheus, and visualized in Grafana.

## 🚀 Running Locally

```bash
git clone https://github.com/Pavezi/phd-resilience-testbed.git
cd phd-resilience-testbed
docker-compose up -d --build
```
