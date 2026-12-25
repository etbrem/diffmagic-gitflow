# syntax=docker/dockerfile:1.7
ARG DIFFTASTIC_SHA=c83b1885c57b4fa3ff568e78a789f1ec072904dd
ARG JAVA_SHA=aa35f2546c879a247102c7b7365a818cab32f572
ARG MAVEN_VERSION=3.8.7
ARG RUST_VERSION=1.75.0
ARG NETWORKX_VERSION=2.8.8
ARG MCP_VERSION=1.30.0

FROM docker.io/library/eclipse-temurin:21-jdk-noble AS builder
ARG DIFFTASTIC_SHA JAVA_SHA MAVEN_VERSION RUST_VERSION NETWORKX_VERSION
# Instrumentation overlay (LIN-12): always off; --build-arg INSTRUMENTATION=on
# would re-enable it (requires OVERLAY=off or matching patches).
ARG INSTRUMENTATION=off
# Local overlay: misc/files/<repo>/ mirrors the upstream layout and replaces
# those files after the pinned checkout. OVERLAY=off builds the pristine pin.
ARG OVERLAY=on
COPY instrumentation /build/instrumentation
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential pkg-config libssl-dev curl ca-certificates git python3 python3-pip \
    && rm -rf /var/lib/apt/lists/*
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --default-toolchain "${RUST_VERSION}"
ENV PATH="/root/.cargo/bin:${PATH}"
RUN mkdir -p /build/maven /build/python-site /build/Diffmagic /build/install/Diffmagic
RUN set -eux; \
    base="https://archive.apache.org/dist/maven/maven-3/${MAVEN_VERSION}/binaries"; \
    curl -fsSL "$base/apache-maven-${MAVEN_VERSION}-bin.tar.gz" -o /tmp/maven.tgz; \
    curl -fsSL "$base/apache-maven-${MAVEN_VERSION}-bin.tar.gz.sha512" -o /tmp/maven.tgz.sha512; \
  checksum="$(grep -Eo '[[:xdigit:]]{128}' /tmp/maven.tgz.sha512 | head -n 1)"; \
  printf '%s  %s\n' "$checksum" /tmp/maven.tgz | sha512sum --check -; \
  tar -xzf /tmp/maven.tgz --strip-components=1 -C /build/maven
# Noble marks the system Python externally managed; this explicit override permits
# these pinned installs (the builder still writes NetworkX into its isolated target).
RUN python3 -m pip install --break-system-packages --disable-pip-version-check --no-compile --no-warn-script-location \
    --target /build/python-site "networkx==${NETWORKX_VERSION}"
RUN set -eux; \
    repo=/build/Diffmagic/difftastic_for_diffmagic; \
    mkdir -p "$repo"; \
    git -C "$repo" init; \
    git -C "$repo" remote add origin https://github.com/peleghila/difftastic_for_diffmagic.git; \
    git -C "$repo" fetch --depth=1 origin "${DIFFTASTIC_SHA}"; \
    git -C "$repo" checkout --detach FETCH_HEAD; \
    test "$(git -C "$repo" rev-parse HEAD)" = "${DIFFTASTIC_SHA}"
RUN set -eux; \
    repo=/build/Diffmagic/diffmagic; \
    mkdir -p "$repo"; \
    git -C "$repo" init; \
    git -C "$repo" remote add origin https://github.com/Bitroix1/diffmagic.git; \
    git -C "$repo" fetch --depth=1 origin "${JAVA_SHA}"; \
    git -C "$repo" checkout --detach FETCH_HEAD; \
    test "$(git -C "$repo" rev-parse HEAD)" = "${JAVA_SHA}"
# Fail-closed overlay: pins, sha256 and clean apply are all checked here; with
# INSTRUMENTATION=off it applies nothing and the build stays pristine.
RUN INSTRUMENTATION="${INSTRUMENTATION}" bash /build/instrumentation/scripts/apply-patches.sh \
      --manifest /build/instrumentation/manifest.json \
      --patches-root /build/instrumentation/patches \
      --require-ready \
      --tree java=/build/Diffmagic/diffmagic \
      --tree difftastic=/build/Diffmagic/difftastic_for_diffmagic
COPY misc/files/diffmagic /build/overlay/diffmagic
COPY misc/files/difftastic_for_diffmagic /build/overlay/difftastic_for_diffmagic
# Local overlay last, so misc/files always wins over the pinned revisions.
# It also wins over instrumentation patches that touch the same files: build
# with INSTRUMENTATION=off when you want instrumented code of an overlaid tree.
RUN set -eux; \
    if [ "${OVERLAY}" = on ]; then \
      if [ "${INSTRUMENTATION}" != off ]; then \
        echo "WARNING: OVERLAY=on replaces instrumented files; use INSTRUMENTATION=off" >&2; \
      fi; \
      cp -a /build/overlay/diffmagic/. /build/Diffmagic/diffmagic/; \
      cp -a /build/overlay/difftastic_for_diffmagic/. /build/Diffmagic/difftastic_for_diffmagic/; \
      chmod +x /build/Diffmagic/difftastic_for_diffmagic/diffmagic.sh; \
    fi
RUN set -eux; \
    repo=/build/Diffmagic/difftastic_for_diffmagic; \
    cargo build --manifest-path "$repo/Cargo.toml" --release; \
    rm -rf "$repo/target/debug" "$repo/.git"
RUN set -eux; \
    repo=/build/Diffmagic/diffmagic; \
    cd "$repo/diffmagicmaven"; \
    /build/maven/bin/mvn -B -q package dependency:build-classpath -Dmdep.outputFile=cp.txt; \
    mkdir -p /build/diffmagic-lib; \
    tr ':' '\n' < cp.txt | while IFS= read -r jar; do \
      [ -z "$jar" ] || install -m 0644 "$jar" /build/diffmagic-lib/; \
    done; \
    rm -rf /root/.m2/repository; \
    rm -rf "$repo/.git"
RUN set -eux; \
    src=/build/Diffmagic; \
    out=/build/install/Diffmagic; \
    mkdir -p "$out/difftastic_for_diffmagic/target/release" "$out/diffmagic/diffmagicmaven"; \
    install -m 0755 "$src/difftastic_for_diffmagic/target/release/difft" "$out/difftastic_for_diffmagic/target/release/difft"; \
    install -m 0755 "$src/difftastic_for_diffmagic/diffmagic.sh" "$out/difftastic_for_diffmagic/diffmagic.sh"; \
    cp -a "$src/diffmagic/diffmagicmaven/target" "$src/diffmagic/diffmagicmaven/pom.xml" "$out/diffmagic/diffmagicmaven/"; \
    install -m 0644 "$src/diffmagic/diffmagicmaven/target/diffmagicmaven-0.0.1-SNAPSHOT.jar" "$out/diffmagic/diffmagicmaven/diffmagicmaven.jar"; \
    cp -a /build/diffmagic-lib "$out/diffmagic/diffmagicmaven/lib"; \
    install -m 0644 "$src/diffmagic/novel_components.py" "$out/diffmagic/novel_components.py"; \
    install -m 0644 "$src/diffmagic/precompute_diffs.py" "$out/diffmagic/precompute_diffs.py"

FROM docker.io/library/eclipse-temurin:21-jre-noble AS runtime
ARG DIFFTASTIC_SHA JAVA_SHA MAVEN_VERSION RUST_VERSION NETWORKX_VERSION MCP_VERSION
LABEL org.opencontainers.image.title="diffmagic" \
      org.opencontainers.image.description="Diffmagic CLI and local viewer host (public repos only)" \
      diffmagic.difftastic.sha="${DIFFTASTIC_SHA}" \
      diffmagic.java.sha="${JAVA_SHA}" \
      diffmagic.maven.version="${MAVEN_VERSION}" \
      diffmagic.rust.version="${RUST_VERSION}" \
      diffmagic.networkx.version="${NETWORKX_VERSION}"
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    git python3 python-is-python3 python3-pip diffutils zip bash ca-certificates gosu \
    && rm -rf /var/lib/apt/lists/*
RUN python3 -m pip install --break-system-packages --disable-pip-version-check --no-cache-dir "mcp==${MCP_VERSION}" \
    && rm -rf /root/.cache/pip
RUN useradd --create-home --uid 10001 diffmagic || true
COPY --from=builder /build/maven /opt/diffmagic/Diffmagic/runtime/apache-maven-3.8.7
COPY --from=builder /build/python-site /opt/diffmagic/Diffmagic/runtime/python-site-packages
COPY --from=builder /build/install/Diffmagic /opt/diffmagic/Diffmagic
COPY scripts /opt/diffmagic/scripts
ARG APP_CACHE_BUST=0
COPY app /opt/diffmagic/app
COPY docker/entrypoint.sh /usr/local/bin/diffmagic
COPY docker/*.py /opt/diffmagic/docker/
RUN chmod +x /usr/local/bin/diffmagic /opt/diffmagic/scripts/*.sh /opt/diffmagic/scripts/materialize-public-git.py \
    && ln -sfn difftastic_for_diffmagic /opt/diffmagic/Diffmagic/difftastic \
    && mkdir -p /data /cache/repos /opt/diffmagic/workspace /opt/diffmagic/var/home \
    /mnt/c/Users/Bitroix/Desktop/Technion/Diff \
    /opt/diffmagic/Diffmagic/difftastic_for_diffmagic/Files \
    && ln -sfn /opt/diffmagic/Diffmagic/difftastic /mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic \
    && chmod -R a+rwX /data /cache/repos /opt/diffmagic/workspace /opt/diffmagic/var \
      /opt/diffmagic/Diffmagic/difftastic_for_diffmagic/Files \
    && chmod 0777 /opt/diffmagic/Diffmagic /mnt/c/Users/Bitroix/Desktop/Technion/Diff \
    && chown -R root:root /opt/diffmagic

# AppCDS archive for the Java analyzer: one training run here lets every
# pipeline run skip most class loading (the archive is optional at runtime).
RUN set -eux; \
    work=/tmp/appcds; \
    maven_dir=/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven; \
    mkdir -p "$work/in/lhs" "$work/in/rhs"; \
    printf 'class A { int f() { return 1; } }\n' > "$work/in/lhs/A.java"; \
    printf 'class A { int f() { return 2; } }\n' > "$work/in/rhs/A.java"; \
    PYTHONPATH=/opt/diffmagic/Diffmagic/runtime/python-site-packages \
      java -XX:ArchiveClassesAtExit="$maven_dir/app.jsa" \
        -cp "$maven_dir/diffmagicmaven.jar:$maven_dir/lib/*" \
        Main "$work/in" /opt/diffmagic/Diffmagic; \
    rm -rf "$work"
WORKDIR /opt/diffmagic
USER root
ENV JAVA_HOME=/opt/java/openjdk \
    HOME=/opt/diffmagic/var/home \
    DIFFMAGIC_HOME=/opt/diffmagic \
    DIFFMAGIC_ROOT=/opt/diffmagic/Diffmagic \
    MAVEN_HOME=/opt/diffmagic/Diffmagic/runtime/apache-maven-3.8.7 \
    PYTHONPATH=/opt/diffmagic/Diffmagic/runtime/python-site-packages \
    PATH=/opt/diffmagic/Diffmagic/runtime/apache-maven-3.8.7/bin:/opt/java/openjdk/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
VOLUME ["/data", "/cache/repos"]
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/diffmagic"]
CMD ["version"]
