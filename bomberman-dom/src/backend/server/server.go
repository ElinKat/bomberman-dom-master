package main

import (
	"fmt"
	"net/http"
)

func main() {
	server := NewServer()
	http.HandleFunc("/ws", server.HandleWS)

	fmt.Println("Server started at port 7777:")
	http.ListenAndServe(":7777", nil)
}
