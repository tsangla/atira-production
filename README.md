# 🎉 Atira - Event & Community Platform

A modern, full-stack event management and social networking platform built with Next.js, Supabase, and Turborepo.

![Status](https://img.shields.io/badge/status-production--ready-green)
![License](https://img.shields.io/badge/license-MIT-blue)

## ✨ Features

### 🎪 Event Management
- Create and manage events with categories, locations, and dates
- RSVP system with status tracking (going/interested/not going)
- Event discovery and search
- Host verification and event moderation

### 💬 Social Features
- Real-time messaging system with instant delivery
- User following/followers network
- Activity feed with posts and comments
- Like and comment on posts and events
- User profiles with stats and badges

### 🪙 Token Economy
- Earn tokens through platform engagement
- Token rewards for event creation, attendance, posts, and comments
- Leaderboard rankings based on token earnings
- Rewards catalog for redeeming tokens
- Achievement badges (Early Adopter, Event Host, Social Butterfly, etc.)

### 🔔 Notifications
- Real-time notifications for:
  - New messages
  - Event RSVPs
  - Post likes and comments
  - New followers
  - Token earnings
- In-app notification center

### 📊 Analytics & Gamification
- User profiles with stats (events hosted, attended, tokens earned)
- Trending events algorithm
- Leaderboards with rankings
- Badge system with tiers (bronze, silver, gold, diamond)

---

## 🏗️ Tech Stack

### Frontend
- **Next.js 14** - App Router with server & client components
- **React 18** - UI framework
- **TypeScript** - Type safety

### Backend
- **Supabase** - PostgreSQL database, authentication, real-time subscriptions
- **Row Level Security (RLS)** - Database-level authorization
- **PostgreSQL Functions** - Custom business logic

### Infrastructure
- **Turborepo** - Monorepo build system
- **pnpm** - Fast, disk-efficient package manager
- **Vercel** - Deployment platform (recommended)

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- pnpm 8+
- Supabase account (free tier works)

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd atira
pnpm install
