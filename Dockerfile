FROM httpd:2.4-alpine

# Copy custom Apache configuration
COPY apache.conf /usr/local/apache2/conf/apache.conf

# Copy the website files
COPY . /usr/local/apache2/htdocs/

# Use custom configuration
RUN sed -i 's|Listen 80|Listen 80|g' /usr/local/apache2/conf/httpd.conf && \
    echo 'Include /usr/local/apache2/conf/apache.conf' >> /usr/local/apache2/conf/httpd.conf

EXPOSE 80

CMD ["httpd", "-D", "FOREGROUND"]