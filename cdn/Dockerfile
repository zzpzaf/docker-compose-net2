# Dockerfile
# ---------------------------------------------------------------------------------------------
# Version 0.0.1 cdn with nginx - 241122
# ---------------------------------------------------------------------------------------------

# Use Debian 12 (Bookworm) as the base image
FROM arm64v8/debian:bookworm 

# If you wish you can install some basic utiliies / packages
# RUN apt-get update && \
#     apt-get install -y sudo wget curl iputils-ping net-tools lsof software-properties-common unzip p7zip-full bzip2 mc git && \
#     apt-get clean && \
#     rm -rf /var/lib/apt/lists/*


# Install Nginx and Node
RUN apt-get -y update && apt-get -y install nginx && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*


# Copy the configuration for the default server for the NGINX
# COPY ./cdn-nginx.conf /etc/nginx/conf.d/default.conf
COPY ./cdn-nginx.conf /etc/nginx/sites-available/default

# Expose port 80 (for serving files) to other containers within the same Docker network (no host mapping)
EXPOSE 80  

# Run the Nginx server 
# CMD ["sh", "-c", "nginx -g 'daemon off;'"]
CMD ["nginx", "-g", "daemon off;"]