#!/bin/bash
# HMS Backend Start Script

# Load environment variables from .env
if [ -f .env ]; then
    set -a
    source .env
    set +a
    echo "✅ Environment variables loaded from .env"
else
    echo "❌ Error: .env file not found in root directory"
    exit 1
fi

export JAVA_HOME=/Users/nirukshithpremkumar/Library/Java/JavaVirtualMachines/ms-21.0.10/Contents/Home
export PATH="$JAVA_HOME/bin:$PATH"

# Navigate to backend and run
cd Backend
./mvnw compile spring-boot:run -Dmaven.test.skip=true -Dspring-boot.run.jvmArguments="-Dapp.data.seed.enabled=true" -Denforcer.skip=true
