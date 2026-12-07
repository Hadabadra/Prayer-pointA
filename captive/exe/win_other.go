//go:build !windows

package main

import (
	"fmt"
	"os/exec"
)

func hidden(name string, args ...string) error { return exec.Command(name, args...).Run() }
func msg(text string)                       { fmt.Println("MSG:", text) }
func hiddenOut(name string, args ...string) (string, error) {
	b, err := exec.Command(name, args...).Output()
	return string(b), err
}

func gui() { fmt.Println("הממשק הגרפי זמין רק ב-Windows") }
