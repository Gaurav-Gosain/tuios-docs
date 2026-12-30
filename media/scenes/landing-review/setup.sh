#!/usr/bin/env bash
# A fresh project. Stage a small API so review can show a complete file.
set -eu
git init -q -b main
mkdir -p cmd/api docs
cat >cmd/api/main.go <<'GO'
package main

import (
	"log"
	"net/http"
)

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", health)

	const addr = ":8080"
	log.Println("listening on", addr)
	log.Fatal(http.ListenAndServe(addr, mux))
}

// health tells the load balancer that the API is ready.
func health(w http.ResponseWriter, r *http.Request) {
	w.WriteHeader(http.StatusOK)
}
GO
printf '# Health check\n\nGET /health returns HTTP 200.\n' >docs/health.md
printf 'module example.com/notes\n\ngo 1.27\n' >go.mod
git add cmd docs go.mod
