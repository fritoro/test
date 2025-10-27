FROM debian:bullseye

RUN apt-get update && apt-get install -y \
    nginx \
    openssl

RUN mkdir -p /etc/nginx/ssl


RUN openssl req -x509 -nodes -days 365 \
    -newkey rsa:2048 \
    -keyout /etc/nginx/ssl/trs.key \
    -out /etc/nginx/ssl/trs.crt \
    -subj "/C=MA/ST=MNTAZA/L=LAGADIR/O=SELF/OU=Dev/CN=aibn-che.42.fr"

# Remove default site
RUN rm -f /etc/nginx/sites-enabled/default

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 443

ENTRYPOINT ["nginx", "-g", "daemon off;"]
