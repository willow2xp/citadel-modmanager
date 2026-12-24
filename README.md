# WARNING THIS PROJECT IS IN ACTIVE DEVELOPMENT AND DOES NOT EVEN WORK AT THE TIME OF WRITING THIS

## Citadel Modmanager

Citadel Modmanager is an extremely simple, and easy to use modmanager for Deadlock!

It's deliberately less featured than other big modmanagers I.E Deadlock Modmanager, Grimoire, etc...

### small feature-set

- Fetch and download mods from gamebana, or your own custom url.
- Enable or disable downloaded mods.
- Enable or disable mod loading.

And thats it, You don't need much else!

## Build info

Citadel Modmanager is built using rust for the backend, and tauri (html,css,js) for the front end!

## The following deps are required

## Linux

### Tauri deps

```bash
sudo dnf check-update
sudo dnf install webkit2gtk4.1-devel \
  openssl-devel \
  curl \
  wget \
  file \
  libappindicator-gtk3-devel \
  librsvg2-devel \
  libxdo-devel
sudo dnf group install "c-development"
```

### Rust

```bash
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
```

### NodeJS

```bash
sudo dnf install node
```

See [Tauri docs](https://v2.tauri.app/start/prerequisites/#linux) for distro specific commands.
