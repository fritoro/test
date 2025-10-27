#!/bin/bash

# HOST=e3r9p17
HOST=localhost
DOMAINE=.1337.ma

if [ "$HOST" = "localhost" ]; then
	DOMAINE=""
fi



## CLIENT .ENV FILE
echo "VITE_API_URL=http://$HOST$DOMAINE:3000/api" > client/.env
echo "VITE_SERVER_URL=http://$HOST$DOMAINE:3000" >> client/.env
echo "VITE_SOCKET_URL=ws://$HOST$DOMAINE:3000" >> client/.env
echo "VITE_HOST=$HOST$DOMAINE" >> client/.env



## GENERAL CONFIGURATION
echo "# Server Configuration" > .env
echo "PORT=3000" >> .env
echo "HOST=0.0.0.0" >> .env
echo "NODE_ENV=development" >> .env
echo "VITE_HOST=$HOST$DOMAINE" >> .env
echo "# CORS Configuration - Allowed origins (comma-separated)" >> .env

echo "" >> .env

echo "# Client Configuration  ">> .env
echo "# VITE_SERVER_URL=http://localhost:3000" >> .env
echo "# VITE_SOCKET_URL=http://localhost:3000" >> .env

echo "" >> .env

echo "VITE_SERVER_URL=http://$HOST$DOMAINE:3000" >> .env
echo "VITE_SOCKET_URL=ws://$HOST$DOMAINE:3000" >> .env

echo "" >> .env

echo "# VITE_API_BASE_URL=http://$HOST$DOMAINE:3000/api" >> .env
echo "VITE_API_BASE_URL=http://$HOST$DOMAINE:3000/api" >> .env
echo "VITE_ENABLE_DEBUG=false" >> .env

echo "" >> .env

echo "# Security - Use strong secrets in production!" >> .env
echo "# Generate new secrets: openssl rand -base64 64" >> .env
echo "ACCESS_TOKEN_SECRET=tagfq_temp_secret_change_in_production_use_64_chars_minimum" >> .env
echo "REFRESH_TOKEN_SECRET=edsfgsg_temp_secret_change_in_production_use_64_chars_minimum" >> .env

echo "" >> .env

echo "# Email Configuration (Nodemailer)" >> .env
echo "EMAIL_SERVICE=gmail" >> .env
echo "EMAIL_USER=domainnetworkus@gmail.com" >> .env
echo "EMAIL_PASSWORD=nttqchnfhhshccal" >> .env
echo "# nttq chnf hhsh ccal" >> .env
echo "EMAIL_FROM=Transcendence <no-reply@myapp.com>" >> .env