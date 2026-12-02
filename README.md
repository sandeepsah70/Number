# Number — Supabase Login & Sign Up App

A modern React + TypeScript + Vite authentication application connected to **Supabase Auth** and a Row-Level Security (RLS) protected **`public.profiles`** Postgres table.

## Features

- **Sign Up** with Full Name, Email, optional Phone Number, and Password
- **Login** with Email & Password
- **Automatic Profile Sync**: A Postgres trigger (`private.handle_new_user`) automatically inserts each new signup into `public.profiles`
- **Profile Dashboard**: Authenticated users can view and update their profile (`full_name`, `phone`) directly in Supabase
- **Row-Level Security (RLS)**: Users can only read, insert, and update their own row in `public.profiles`

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` (or update the values if pointing to a different Supabase project):
   ```bash
   cp .env.example .env.local
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

## Database Schema

The SQL schema (table, RLS policies, and triggers) is stored in [`supabase/schema.sql`](./supabase/schema.sql).
