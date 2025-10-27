# 🏓 Pong Platform

> A modern, real-time multiplayer Pong game with tournaments, chat, and comprehensive user management

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Fastify](https://img.shields.io/badge/Fastify-000000?style=flat&logo=fastify&logoColor=white)](https://www.fastify.io/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=flat&logo=socket.io&logoColor=white)](https://socket.io/)
[![SQLite](https://img.shields.io/badge/SQLite-07405E?style=flat&logo=sqlite&logoColor=white)](https://www.sqlite.org/)

## ✨ Features

### 🎮 Game Modes
- **Local Multiplayer** - Play with friends on the same device
- **Remote Multiplayer** - Real-time online matches with 60 FPS physics
- **Tournament System** - Organized brackets with elimination rounds
- **Matchmaking** - Automatic pairing with other players

### 🔐 User Management  
- **JWT Authentication** - Secure login with refresh tokens
- **Multi-session Support** - Play from multiple devices
- **User Profiles** - Customizable player profiles and aliases
- **Friend System** - Connect with other players

### 💬 Real-time Communication
- **Live Chat** - Instant messaging with typing indicators
- **Game Invitations** - Direct challenge system
- **Tournament Notifications** - Real-time updates and alerts

### 📊 Analytics & Stats
- **Player Statistics** - Comprehensive performance tracking
- **Match History** - Detailed game records and replays

### 🎨 Customization
- **Multiple Themes** - Various visual styles and color schemes
- **Game Settings** - Customizable ball speed, paddle size, and scoring

## 🏗️ Tech Stack

### Frontend
- **React 18** - Modern UI library with hooks and concurrent features
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first styling
- **Zustand** - Lightweight state management
- **Socket.IO Client** - Real-time communication

### Backend  
- **Fastify** - High-performance web framework
- **Socket.IO** - WebSocket communication
- **SQLite** - Embedded database
- **JWT** - Authentication and authorization
- **bcrypt** - Password hashing
- **TypeScript** - End-to-end type safety

### Infrastructure
- **Real-time Architecture** - 60 FPS authoritative server game loop
- **Activity Management** - User state and concurrency control
- **Tournament Engine** - Bracket management and match coordination
- **Rate Limiting** - API protection and abuse prevention

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/VIBE08/pong.git
cd pong

# Install dependencies
npm install

# Install client dependencies
cd client && npm install && cd ..

# Install server dependencies  
cd server && npm install && cd ..
```

### Environment Setup

Create `.env` files in both `client/` and `server/` directories:

**server/.env**
```env
ACCESS_TOKEN_SECRET=your_access_token_secret_here
REFRESH_TOKEN_SECRET=your_refresh_token_secret_here
NODE_ENV=development
PORT=3000
```

**client/.env**
```env
VITE_SERVER_URL=http://localhost:3000
VITE_WS_URL=ws://localhost:3000
```

### Development

```bash
# Start the development environment
npm run dev

# Or start components separately:

# Start server (from /server)
npm run dev

# Start client (from /client) 
npm run dev
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000/api
- **WebSocket**: ws://localhost:3000

## 🎯 Usage

### Playing Games

1. **Register/Login** to create your account
2. **Local Game**: Start a local game to play with someone on the same device
3. **Remote Game**: Send invites to other players or join matchmaking
4. **Tournaments**: Create or join tournaments for competitive play

### Game Controls

- **Player 1 (Left Paddle)**: `W` (up) / `S` (down)
- **Player 2 (Right Paddle)**: `↑` (up) / `↓` (down)

### Tournament System

1. **Create Tournament**: Set name and start time
2. **Join Tournament**: Register before the countdown ends
3. **Play Matches**: Accept bracket invitations when ready
4. **Advance**: Win matches to progress through the bracket

## 🏛️ Architecture

### Real-time Game Engine
- **Authoritative Server**: All game physics calculated server-side
- **60 FPS Loop**: Consistent frame rate for smooth gameplay
- **Client Prediction**: Reduced input lag with interpolation
- **State Synchronization**: Efficient delta updates

### User Activity Management
- **Lock System**: Prevents conflicting actions (matches, tournaments, invites)
- **State Tracking**: Real-time user status and availability
- **Automatic Cleanup**: Server restart handles stuck states

### Database Design
- **SQLite**: Lightweight, embedded database
- **JSON Storage**: Flexible tournament and game state persistence
- **Optimized Queries**: Efficient data retrieval and updates

## 📁 Project Structure

```
pong/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── pages/          # Route components
│   │   ├── store/          # Zustand state management
│   │   ├── context/        # React context providers
│   │   └── lib/            # Utilities and configuration
│   └── package.json
├── server/                 # Fastify backend
│   ├── src/
│   │   ├── controllers/    # HTTP route handlers
│   │   ├── models/         # Database models and queries
│   │   ├── socket/         # Socket.IO event handlers
│   │   ├── game/           # Game engine and room management
│   │   ├── tournament/     # Tournament system
│   │   ├── middleware/     # Authentication and validation
│   │   └── routes/         # API route definitions
│   └── package.json
├── shared/                 # Shared types and utilities
├── docs/                   # Documentation
└── README.md
```

## 🔌 API Reference

### Authentication Endpoints
```
POST   /api/signin          # User login with credentials
POST   /api/signup          # Register new user account
GET    /api/logout          # Logout and invalidate session
GET    /api/token/new       # Refresh access token using refresh token
```

### User & Data Endpoints
```
GET    /api/users           # List all users (authenticated)
GET    /api/user/:id        # Get specific user profile
GET    /api/messages        # Retrieve chat message history
```

### Real-time Socket.IO Events

**Game Events:**
- `join_game` - Join a game room
- `start_game` - Initiate game start
- `game_input` - Send player input (paddle movement)
- `game_state` - Receive game state updates (60 FPS)

**Chat Events:**
- `send_message` - Send a chat message
- `receive_message` - Receive incoming messages
- `typing` - Typing indicator

**Tournament Events:**
- `tournament_create` - Create new tournament
- `tournament_join` - Join existing tournament
- `tournament_match_invite` - Receive match invitation

**User Activity Events:**
- `user_locked` - User is busy in another activity
- `user_unlocked` - User is now available
- `invite_received` - Incoming game invitation



## 🚀 Deployment

### Production Build

```bash
# Build the client
cd client && npm run build

# Build the server  
cd server && npm run build

# Start production server
npm start
```

### Production Environment Variables

**server/.env (Production)**
```env
NODE_ENV=production
ACCESS_TOKEN_SECRET=your_secure_256_bit_random_string
REFRESH_TOKEN_SECRET=your_different_secure_256_bit_random_string
PORT=3000
ALLOWED_ORIGINS=https://your-domain.com,https://www.your-domain.com
DATABASE_PATH=/path/to/production/database.db
```

**client/.env.production**
```env
VITE_SERVER_URL=https://your-api-domain.com
VITE_WS_URL=wss://your-api-domain.com
```

> ⚠️ **Security Note**: Generate strong, unique secrets for production. Never commit `.env` files to version control.

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Write tests for new features
- Update documentation for API changes
- Use conventional commit messages
- Ensure all tests pass before submitting



## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Socket.IO team for excellent real-time capabilities
- Fastify community for the high-performance framework
- React team for the outstanding developer experience
- Open source community for inspiration and tools



---

<div align="center">

**Made with ❤️ by the Pong Platform Team**

[Website](https://your-domain.com) • [Documentation](./docs/) • [API Reference](./docs/api.md)

</div>
