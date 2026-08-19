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

# Auto-detect JAVA_HOME if not set or invalid
if [ -z "$JAVA_HOME" ] || [ ! -d "$JAVA_HOME" ]; then
    if [ -d "/opt/homebrew/opt/openjdk@21" ]; then
        export JAVA_HOME="/opt/homebrew/opt/openjdk@21"
    elif [ -d "/opt/homebrew/opt/openjdk" ]; then
        export JAVA_HOME="/opt/homebrew/opt/openjdk"
    elif [ -d "/usr/local/opt/openjdk@21" ]; then
        export JAVA_HOME="/usr/local/opt/openjdk@21"
    elif [ -x /usr/libexec/java_home ]; then
        DETECTED_JAVA_HOME=$(/usr/libexec/java_home 2>/dev/null)
        if [ ! -z "$DETECTED_JAVA_HOME" ] && [ -d "$DETECTED_JAVA_HOME" ]; then
            export JAVA_HOME="$DETECTED_JAVA_HOME"
        fi
    fi
fi

if [ ! -z "$JAVA_HOME" ]; then
    export PATH="$JAVA_HOME/bin:$PATH"
fi

# Auto-free port 8081 if previously occupied
PORT=8081
PID=$(lsof -ti :$PORT)
if [ ! -z "$PID" ]; then
    echo "⚠️ Port $PORT is already in use by PID(s): $PID. Stopping previous process..."
    kill -9 $PID 2>/dev/null || true
    sleep 1
fi

export MAVEN_OPTS="-Xmx512m"

# Navigate to backend and run
cd Backend
./mvnw compile spring-boot:run -Dmaven.test.skip=true -Dspring-boot.run.jvmArguments="-Dapp.data.seed.enabled=true -Xmx768m -Xms256m" -Denforcer.skip=true
