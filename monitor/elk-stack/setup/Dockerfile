FROM elasticsearch:8.14.3

COPY ./tools/setup.sh /usr/share/elasticsearch/setup.sh

USER root

RUN chmod +x /usr/share/elasticsearch/setup.sh

ENTRYPOINT ["/usr/share/elasticsearch/setup.sh"]