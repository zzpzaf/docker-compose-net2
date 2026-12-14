
# Dockerfile
# Version 0.0.1 backend Dockerfile with JAVA OpenJDK version 17 from eclipse-temurin:17  - 240928
# ---------------------------------------------------------------------------------------------

FROM arm64v8/debian:bookworm

# Java Installation and related settings
ENV JAVA_HOME=/opt/java/openjdk
COPY --from=eclipse-temurin:17 $JAVA_HOME $JAVA_HOME
ENV PATH="${JAVA_HOME}/bin:${PATH}"

# Install Supervisor
RUN apt-get update && apt-get install -y supervisor && mkdir -p /var/log/supervisor

# Copy the supervisor program definition (supervisord runs java -jar /usr/share1/api/app.jar directly)
# 261214 - run_jar.sh (newest-jar polling + pkill) has been retired; see blogapp.conf
COPY blogapp.conf /etc/supervisor/conf.d/blogapp.conf

# Expose port 8080 to other containers within the same Docker network (no host mapping)
EXPOSE 8080  

# Keep the container running by tailing /dev/null
# CMD ["tail", "-f", "/dev/null"]

# Set the entrypoint to Supervisor
# 261214 - Use Debian's main config explicitly (-c): without it, supervisord picked up
# /usr/share1/supervisord.conf from the working dir, which has no supervisorctl section.
# -n keeps supervisord in the foreground (the container's main process).
CMD ["/usr/bin/supervisord", "-n", "-c", "/etc/supervisor/supervisord.conf"]