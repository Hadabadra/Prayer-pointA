//go:build !windows

package main

import (
	"fmt"
	"os/exec"
)

func hidden(name string, args ...string) error { return exec.Command(name, args...).Run() }
func msg(text string)                       { fmt.Println("MSG:", text) }
