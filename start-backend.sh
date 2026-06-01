#!/bin/bash
# HMS Backend Start Script

# Load environment variables from .env
if [ -f .env ]; then
    export $(grep -v '^#' .env | xargs)
    echo "✅ Environment variables loaded from .env"
else
    echo "❌ Error: .env file not found in root directory"
    exit 1
fi

# Navigate to backend and run
cd Backend
./mvnw spring-boot:run -Denforcer.skip=true
