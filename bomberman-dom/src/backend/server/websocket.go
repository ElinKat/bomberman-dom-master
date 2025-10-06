package main

import (
	"encoding/json"
	"fmt"
	"log"
	"math/rand"
	"net/http"
	"sync"
	"time"

	gamemap "bomberman"

	"github.com/gorilla/websocket"
)

type WebSocketMessage struct {
	DataType string      `json:"dataType"`
	Data     interface{} `json:"data"`
}

type UsernameAndLobby struct {
	username string
	lobby    int
}

type Server struct {
	conns   map[*websocket.Conn]UsernameAndLobby
	mu      sync.Mutex
	lobbies []map[*websocket.Conn]string
	lobby   int
}

type Point struct {
	X float64
	Y float64
}

func NewServer() *Server {
	return &Server{
		conns:   make(map[*websocket.Conn]UsernameAndLobby),
		lobbies: make([]map[*websocket.Conn]string, 0),
		lobby:   0,
	}
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

var points []Point

func (s *Server) HandleWS(w http.ResponseWriter, r *http.Request) {
	ws, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("error upgrading: ", err)
	}
	fmt.Println("new incoming connection from client:", ws.RemoteAddr())
	defer s.removeConnection(ws)

	s.handleMessages(ws)
}

func (s *Server) handleMessages(ws *websocket.Conn) {

	for {
		messageType, message, err := ws.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("error: %v\n", err)
			}
			log.Println("Error reading message:", err)
			s.removeConnection(ws)
			break
		}

		var wsMessage WebSocketMessage
		if err := json.Unmarshal(message, &wsMessage); err != nil {
			log.Println("Error decoding JSON:", err)
			continue
		}

		var response WebSocketMessage

		switch wsMessage.DataType {
		case "initialMap":
			response.DataType = wsMessage.DataType
			response.Data = gamemap.GenerateGameMap()
		case "enterGame":
			s.mu.Lock()
			s.conns[ws] = s.addUsernameAndLobby(ws, wsMessage.Data.(map[string]interface{})["username"].(string))
			s.mu.Unlock()
			s.countDown(ws, messageType, response)
			response.DataType = wsMessage.DataType
			response.Data = s.getUsersInLobby(ws)
		case "playerMovement", "playerBomb", "playerPowerUp", "userDead", "chatMessage", "playerDead":
			response.DataType = wsMessage.DataType
			response.Data = wsMessage.Data
		case "startGame":
			response.DataType = wsMessage.DataType
			response.Data = s.getUsersInLobby(ws)
		case "closeLobby":
			s.lobby++
			continue
		case "newGame":
			s.moveToNewLobby(ws)
			s.countDown(ws, messageType, response)
			response.DataType = wsMessage.DataType
			response.Data = s.getUsersInLobby(ws)
			points = nil
			// s.messageUser(ws, messageType, response)
			// continue
		case "generatePowerUp":
			data := wsMessage.Data.(map[string]interface{})
			newPoint := Point{X: data["x"].(float64), Y: data["y"].(float64)}

			//fmt.Println("wsMessage: ", wsMessage, !containsPoint(points, newPoint))
			if !containsPoint(points, newPoint) {
				points = append(points, newPoint)
				response.DataType = wsMessage.DataType
				if rand.Intn(100) < 50 { // 50% chance
					choices := []string{"bomb", "flames", "speed"}
					powerUpType := choices[rand.Intn(len(choices))]
					response.Data = map[string]interface{}{
						"type": powerUpType,
						"x":    newPoint.X,
						"y":    newPoint.Y,
					}
				} else {
					// fmt.Println("shit RNG, get rekt")
					continue
				}
			} else {
				// fmt.Println("Already generated on this tile")
				continue
			}

		default:
			fmt.Println("Invalid request/not implemented: ", wsMessage.DataType)
			response.DataType = wsMessage.DataType
			response.Data = "Invalid request/not implemented"
		}

		s.messageLobby(ws, messageType, response)
	}
}

func containsPoint(points []Point, p Point) bool {
	const epsilon = 1e-9 // Define a small tolerance value
	for _, point := range points {
		if floatEqual(point.X, p.X, epsilon) && floatEqual(point.Y, p.Y, epsilon) {
			return true
		}
	}
	return false
}

func floatEqual(a, b, epsilon float64) bool {
	return (a-b) < epsilon && (b-a) < epsilon
}

func (s *Server) messageUser(ws *websocket.Conn, messageType int, response WebSocketMessage) {
	jsonResponse, err := json.Marshal(response)
	if err != nil {
		log.Println("Error marshaling JSON:", err)
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	if err := ws.WriteMessage(messageType, jsonResponse); err != nil {
		log.Println("write error in messageLobby:", err)
		s.removeConnection(ws)
	}
}

// Comminucates only to the people in the same lobby.
func (s *Server) messageLobby(ws *websocket.Conn, messageType int, response WebSocketMessage) {
	// fmt.Println("Hey lobby!")

	jsonResponse, err := json.Marshal(response)
	if err != nil {
		log.Println("Error marshaling JSON:", err)
	}

	// fmt.Println("jsonresponse: ", jsonResponse)
	s.mu.Lock()
	defer s.mu.Unlock()

	// fmt.Println(s.conns[ws].lobby)
	wsLobby := s.conns[ws].lobby
	// fmt.Println(s.lobbies[wsLobby])

	for ws := range s.lobbies[wsLobby] {
		if err := ws.WriteMessage(messageType, jsonResponse); err != nil {
			log.Println("write error in messageLobby:", err)
			s.removeConnection(ws)
		}
	}
}

func (s *Server) removeConnection(ws *websocket.Conn) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if _, ok := s.conns[ws]; ok {
		// fmt.Println("ws lobby: ", s.conns[ws].lobby)
		ws.Close()
		delete(s.lobbies[s.conns[ws].lobby], ws)
		// s.leaveLobbyNotification(ws)
		delete(s.conns, ws)
		fmt.Println("connection removed:", ws.LocalAddr())
		fmt.Println(s.lobbies)
	}
}

func (s *Server) getUsersInLobby(ws *websocket.Conn) []string {
	var allUsers []string
	for _, user := range s.lobbies[s.conns[ws].lobby] {
		allUsers = append(allUsers, user)
	}
	return allUsers
}

func (s *Server) addUsernameAndLobby(ws *websocket.Conn, username string) UsernameAndLobby {
	var usernameAndLobby UsernameAndLobby
	usernameAndLobby.username = username
	usernameAndLobby.lobby = s.lobby

	// Ensure the lobby map is initialized
	if len(s.lobbies) <= s.lobby {
		s.lobbies = append(s.lobbies, make(map[*websocket.Conn]string))
	} else if s.lobbies[s.lobby] == nil {
		s.lobbies[s.lobby] = make(map[*websocket.Conn]string)
	}

	s.lobbies[s.lobby][ws] = username

	if len(s.lobbies[s.lobby]) == 4 {
		s.lobby++
	}

	return usernameAndLobby
}

func (s *Server) countDown(ws *websocket.Conn, messageType int, response WebSocketMessage) {
	wsLobby := s.conns[ws].lobby

	if len(s.lobbies[wsLobby]) != 2 {
		return
	}

	go func(ws *websocket.Conn, messageType int, response WebSocketMessage) {
		response.DataType = "countdown"

		for i := 20; i >= 0; i-- {
			time.Sleep(time.Second)

			// check if there are still enough people in the lobby
			if len(s.lobbies[s.conns[ws].lobby]) < 2 {
				fmt.Println("stopping countdown")
				response.DataType = "stopCountdown"
				response.Data = s.getUsersInLobby(ws)
				s.messageLobby(ws, messageType, response)
				return
			}

			// if already 4 people in lobby, break and go to next counter
			if len(s.lobbies[s.conns[ws].lobby]) == 4 {
				i = 0
			}

			// fmt.Println("people in lobby: ", len(s.lobbies[s.conns[ws].lobby]))
			response.Data = i
			s.messageLobby(ws, messageType, response)
		}

		if len(s.lobbies[s.conns[ws].lobby]) != 4 {
			s.lobby++
		}

		for j := 10; j >= 0; j-- {
			time.Sleep(time.Second)

			// check if there are still enough people in the lobby
			if len(s.lobbies[s.conns[ws].lobby]) < 2 {
				response.DataType = "stopCountdown"
				response.Data = s.getUsersInLobby(ws)
				s.messageLobby(ws, messageType, response)
				return
			}

			response.Data = j
			s.messageLobby(ws, messageType, response)
		}

		time.Sleep(time.Second)
		response.DataType = "startGame"
		response.Data = s.getUsersInLobby(ws)
		s.messageLobby(ws, messageType, response)
	}(ws, messageType, response)
}

func (s *Server) moveToNewLobby(ws *websocket.Conn) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if _, ok := s.conns[ws]; !ok {
		fmt.Println("No websocket to move: ", ws)
		return
	}

	// delete from old lobby
	delete(s.lobbies[s.conns[ws].lobby], ws)
	// fmt.Printf("lobbies: %v\n, current lobby: %v\n, ws lobby: %v\n", s.lobbies, s.lobby, s.conns[ws].lobby)

	// new lobby value for the user.
	var wsNewUsernameAndLobby UsernameAndLobby
	wsNewUsernameAndLobby.lobby = s.lobby
	wsNewUsernameAndLobby.username = s.conns[ws].username
	s.conns[ws] = wsNewUsernameAndLobby

	// Ensure the lobby map is initialized
	if len(s.lobbies) <= s.lobby {
		s.lobbies = append(s.lobbies, make(map[*websocket.Conn]string))
	} else if s.lobbies[s.lobby] == nil {
		s.lobbies[s.lobby] = make(map[*websocket.Conn]string)
	}

	s.lobbies[s.lobby][ws] = s.conns[ws].username

	if len(s.lobbies[s.lobby]) == 4 {
		s.lobby++
	}
}

func (s *Server) leaveLobbyNotification(ws *websocket.Conn) {
	if len(s.lobbies[s.conns[ws].lobby]) < 1 {
		fmt.Println("can't leave lobby, 0 people in it")
		return
	}

	// fmt.Println("Hey2!")
	var response WebSocketMessage
	response.DataType = "leaveLobby"
	response.Data = s.conns[ws].username

	// fmt.Println("lobby: ", s.lobbies[s.conns[ws].lobby])
	s.messageLobby(ws, 1, response)
}
