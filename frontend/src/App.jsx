import { Routes, Route, Navigate } from "react-router-dom";
import { getToken } from "./api";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Home from "./pages/Home.jsx";
import GoldPage from "./pages/GoldPage.jsx";
import Layout from "./components/Layout.jsx";
import Page from "./components/Page.jsx";
import Todos from "./components/Todos.jsx";
import Notes from "./components/Notes.jsx";
import Cricket from "./components/Cricket.jsx";
import Movies from "./components/Movies.jsx";

function Protected({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Home />} />
        <Route path="todos" element={
          <Page title="To-do" subtitle="Tasks with due dates and reminders" narrow><Todos /></Page>
        } />
        <Route path="notes" element={
          <Page title="Notes" subtitle="Everything you have written, including your gold notes" narrow><Notes /></Page>
        } />
        <Route path="gold" element={<GoldPage />} />
        <Route path="cricket" element={
          <Page title="Cricket" subtitle="Live scores and recent results" narrow><Cricket /></Page>
        } />
        <Route path="movies" element={
          <Page title="Movies" subtitle="Search a movie for its IMDb rating and user reviews"><Movies /></Page>
        } />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
