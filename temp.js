// # Uninstall via Homebrew
// brew uninstall docker docker - desktop
// brew uninstall colima  # If you have this too
// brew uninstall docker - machine

// # Remove all Docker data
// rm - rf ~/.docker
// rm - rf ~/Library/Containers / com.docker.docker
// rm - rf ~/Library/Group\ Containers / group.com.docker

// # Clear Homebrew caches
// brew cleanup

// Then install official Docker Desktop:

// Go to https://www.docker.com/products/docker-desktop
// Download the correct version:
// Apple Silicon(M1 / M2 / M3): Docker.dmg for Apple Silicon
// Intel: Docker.dmg for Intel
// Install by dragging to Applications folder
// Open Docker Desktop from Applications
// Wait for "Engine running" message
// Verify it works:

// docker ps
// docker run hello - world
// Homebrew's Docker is maintained by the community and lags behind. The official installer is the way to go on Mac.

// Let me know if it works after the official install!