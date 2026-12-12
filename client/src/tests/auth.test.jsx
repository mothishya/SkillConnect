import { describe, expect, test, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("../services", () => ({
  authService: { me: vi.fn(), login: vi.fn(), logout: vi.fn(), register: vi.fn() },
}));

import { authService } from "../services";
import { AuthProvider } from "../context/AuthContext";
import { ProtectedRoute } from "../components/ProtectedRoute";
import Login from "../pages/Login";

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<p>Dashboard content</p>} />
          </Route>
          <Route element={<ProtectedRoute roles={["admin"]} />}>
            <Route path="/admin" element={<p>Admin content</p>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );

beforeEach(() => vi.clearAllMocks());

describe("Authentication UI", () => {
  test("redirects anonymous visitors from protected pages to login", async () => {
    authService.me.mockRejectedValue(new Error("401"));
    renderAt("/dashboard");
    expect(await screen.findByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
  });

  test("restores the session and shows protected content", async () => {
    authService.me.mockResolvedValue({ user: { _id: "1", name: "Asha", role: "student" } });
    renderAt("/dashboard");
    expect(await screen.findByText("Dashboard content")).toBeInTheDocument();
  });

  test("students cannot open admin routes", async () => {
    authService.me.mockResolvedValue({ user: { _id: "1", name: "Asha", role: "student" } });
    renderAt("/admin");
    expect(await screen.findByText("Dashboard content")).toBeInTheDocument();
    expect(screen.queryByText("Admin content")).not.toBeInTheDocument();
  });

  test("login validates input, then submits and shows server errors", async () => {
    authService.me.mockRejectedValue(new Error("401"));
    authService.login.mockRejectedValueOnce({ response: { data: { message: "Email or password is incorrect." } } });
    const user = userEvent.setup();
    renderAt("/login");
    await screen.findByRole("heading", { name: /welcome back/i });

    await user.click(screen.getByRole("button", { name: /log in/i }));
    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(authService.login).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Email"), "asha@test.edu");
    await user.type(screen.getByLabelText("Password"), "wrongpass1");
    await user.click(screen.getByRole("button", { name: /log in/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");
    expect(authService.login).toHaveBeenCalledWith({ email: "asha@test.edu", password: "wrongpass1" });
  });

  test("successful login navigates to the dashboard", async () => {
    authService.me.mockRejectedValue(new Error("401"));
    authService.login.mockResolvedValue({ user: { _id: "1", name: "Asha", role: "student" } });
    const user = userEvent.setup();
    renderAt("/login");
    await user.type(await screen.findByLabelText("Email"), "asha@test.edu");
    await user.type(screen.getByLabelText("Password"), "Passw0rd1");
    await user.click(screen.getByRole("button", { name: /log in/i }));
    await waitFor(() => expect(screen.getByText("Dashboard content")).toBeInTheDocument());
  });
});
