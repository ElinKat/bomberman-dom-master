package gamemap

import (
	"math/rand"
)

const (
	EMPTY = 0
	WALL  = 1
	BLOCK = 2
)

type PowerUp struct {
	Type  string
	Power string
}

func GenerateGameMap() [][]interface{} {
	// Initialize a 10x10 array
	gameMap := make([][]interface{}, 10)
	for i := range gameMap {
		gameMap[i] = make([]interface{}, 10)
		for j := range gameMap[i] {
			gameMap[i][j] = BLOCK
		}
	}

	// Add walls
	wallPositions := [][]int{
		{1, 1}, {1, 3}, {3, 1},
		{1, 8}, {1, 6}, {3, 8},
		{8, 1}, {6, 1}, {8, 3},
		{8, 8}, {6, 8}, {8, 6},
		{4, 5}, {5, 4},
	}
	for _, pos := range wallPositions {
		x, y := pos[0], pos[1]
		gameMap[x][y] = WALL
	}

	// Define corners and their adjacent tiles
	corners := []struct {
		startX   int
		startY   int
		adjacent [][]int
	}{
		{0, 0, [][]int{{0, 1}, {1, 0}}}, // Top-left
		{0, 9, [][]int{{0, 8}, {1, 9}}}, // Top-right
		{9, 0, [][]int{{8, 0}, {9, 1}}}, // Bottom-left
		{9, 9, [][]int{{8, 9}, {9, 8}}}, // Bottom-right
	}

	// Function to create empty tiles for a corner
	createCornerArea := func(startX, startY int, adjacentTiles [][]int) {
		tilesToClear := [][]int{{startX, startY}}
		tilesToClear = append(tilesToClear, adjacentTiles...)

		// Ensure tiles are within bounds and set to EMPTY
		for _, tile := range tilesToClear {
			x, y := tile[0], tile[1]
			if x >= 0 && x < 10 && y >= 0 && y < 10 {
				gameMap[x][y] = EMPTY
			}
		}

		// Randomly add 4 more empty tiles within a 4x4 area around the corner
		additionalTiles := [][]int{}
		attempts := 0
		maxAttempts := 100

		for len(additionalTiles) < 4 && attempts < maxAttempts {
			attempts++
			x := startX + rand.Intn(4)
			y := startY + rand.Intn(4)

			// Check if the tile is within bounds, is a BLOCK, and is not already added
			if x >= 0 && x < 10 && y >= 0 && y < 10 &&
				gameMap[x][y] == BLOCK &&
				!contains(tilesToClear, x, y) &&
				!contains(additionalTiles, x, y) {
				additionalTiles = append(additionalTiles, []int{x, y})
				gameMap[x][y] = EMPTY
			}
		}
	}

	// Create empty starting areas in each corner
	for _, corner := range corners {
		createCornerArea(corner.startX, corner.startY, corner.adjacent)
	}
	return gameMap

}

// Helper function to check if a position exists in a list of tiles
func contains(tiles [][]int, x, y int) bool {
	for _, tile := range tiles {
		if tile[0] == x && tile[1] == y {
			return true
		}
	}
	return false
}
