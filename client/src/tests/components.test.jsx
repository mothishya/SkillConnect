import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

vi.mock("../context/SocketContext", () => ({ useSocket: () => ({ online: { u1: true } }) }));
vi.mock("../context/ToastContext", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }) }));
vi.mock("../services", () => ({ connectionService: { send: vi.fn() }, chatService: { start: vi.fn() } }));

import StudentCard from "../components/StudentCard";
import Pagination from "../components/Pagination";
import { StarInput } from "../components/StarRating";

describe("Reusable components", () => {
  test("StudentCard shows skills, rating, reasons and a connect action", () => {
    render(
      <MemoryRouter>
        <StudentCard
          student={{ _id: "u1", name: "Maya Iyer", department: "CSE", college: "Anna University", ratingAverage: 4.5, ratingCount: 2, skillsOffered: [{ name: "React", proficiency: "expert" }], skillsWanted: ["Figma"], connection: null }}
          reasons={["Can teach React (expert)", "Mutual skill exchange"]}
        />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "Maya Iyer" })).toHaveAttribute("href", "/students/u1");
    expect(screen.getByText("React · expert")).toBeInTheDocument();
    expect(screen.getByText("Figma")).toBeInTheDocument();
    expect(screen.getByText(/Mutual skill exchange/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Rated 4.5 out of 5/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /connect/i })).toBeInTheDocument();
    expect(screen.getByTitle("Online")).toBeInTheDocument();
  });

  test("Pagination disables buttons at the edges and reports page changes", async () => {
    const onPage = vi.fn();
    render(<Pagination pagination={{ page: 1, totalPages: 3 }} onPage={onPage} />);
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(onPage).toHaveBeenCalledWith(2);
  });

  test("StarInput selects a rating", async () => {
    const onChange = vi.fn();
    render(<StarInput value={3} onChange={onChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "5 stars" }));
    expect(onChange).toHaveBeenCalledWith(5);
  });
});
