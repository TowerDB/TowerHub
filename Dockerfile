# syntax=docker/dockerfile:1

# Build the React client.
FROM node:26.13.0-alpine3.24 AS client
WORKDIR /src/Client
COPY Client/package.json Client/package-lock.json ./
RUN npm ci
COPY Client/ ./
RUN npm run build

# Publish the API, with the built client in wwwroot.
FROM mcr.microsoft.com/dotnet/sdk:10.0.403 AS server
WORKDIR /src
COPY global.json ./
COPY Server/Tower.Server.csproj Server/
RUN dotnet restore Server/Tower.Server.csproj
COPY Server/ Server/
COPY --from=client /src/Client/dist/ Server/wwwroot/
RUN dotnet publish Server/Tower.Server.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0.14
WORKDIR /app
# The hosting platform terminates HTTPS; trust its X-Forwarded-* headers.
ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
COPY --from=server /app ./
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Tower.Server.dll"]
