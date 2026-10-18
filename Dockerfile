# syntax=docker/dockerfile:1

# Build the React client.
FROM node:24-alpine AS client
WORKDIR /src/Client
COPY Client/package.json Client/package-lock.json ./
RUN npm ci
COPY Client/ ./
RUN npm run build

# Publish the API, with the built client in wwwroot, and the database migrator.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS server
WORKDIR /src
COPY global.json ./
COPY Server/Tower.Server.csproj Server/
COPY Database/Tower.Database.csproj Database/
RUN dotnet restore Server/Tower.Server.csproj \
    && dotnet restore Database/Tower.Database.csproj
COPY Server/ Server/
COPY Database/ Database/
COPY --from=client /src/Client/dist/ Server/wwwroot/
RUN dotnet publish Server/Tower.Server.csproj -c Release -o /app --no-restore \
    && dotnet publish Database/Tower.Database.csproj -c Release -o /app/migrator --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
# The hosting platform terminates HTTPS; trust its X-Forwarded-* headers.
ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
COPY --from=server /app ./
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Tower.Server.dll"]
