# Applies the migrations. Runs as its own Railway service, with its root directory set to Database/.
FROM flyway/flyway:13.12.0-alpine
COPY Migrations/ /migrations/
# The database comes from FLYWAY_URL, FLYWAY_USER and FLYWAY_PASSWORD.
ENV FLYWAY_LOCATIONS=filesystem:/migrations
CMD ["migrate"]
