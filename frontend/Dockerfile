# Contenedor Frontend: sitio responsivo de La Nonna servido por Apache + PHP.
FROM php:8.3-apache
COPY . /var/www/html/
RUN rm -f /var/www/html/Dockerfile && chown -R www-data:www-data /var/www/html
EXPOSE 80
