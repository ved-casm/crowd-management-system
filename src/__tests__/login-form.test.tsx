import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginForm } from "@/app/login/login-form";

const replace = jest.fn();
const refresh = jest.fn();
let search = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
  useSearchParams: () => search,
}));

const mockFetch = (status: number, body: unknown) =>
  (global.fetch = jest.fn().mockResolvedValue({ ok: status < 400, status, json: async () => body }) as jest.Mock);

describe("LoginForm", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    search = new URLSearchParams();
  });

  it("masks the password and toggles visibility", async () => {
    render(<LoginForm />);
    const pw = screen.getByLabelText("Password");
    expect(pw).toHaveAttribute("type", "password");
    await userEvent.click(screen.getByRole("button", { name: /show password/i }));
    expect(pw).toHaveAttribute("type", "text");
    await userEvent.click(screen.getByRole("button", { name: /hide password/i }));
    expect(pw).toHaveAttribute("type", "password");
  });

  it("validates empty fields inline without calling the API", async () => {
    mockFetch(200, {});
    render(<LoginForm />);
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/enter your login id and password/i);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("shows the server error inline on failed authentication", async () => {
    mockFetch(401, { error: "Invalid login ID or password" });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Log In"), "test@test.com");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid login ID or password");
    expect(replace).not.toHaveBeenCalled();
  });

  it("redirects to the dashboard after successful login", async () => {
    mockFetch(200, { ok: true });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Log In"), "test@test.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe("/api/auth/login");
    expect(JSON.parse(init.body)).toEqual({ email: "test@test.com", password: "secret" });
  });

  it("returns to the requested page but ignores external redirects", async () => {
    mockFetch(200, { ok: true });
    search = new URLSearchParams({ next: "/entries" });
    const { unmount } = render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Log In"), "a");
    await userEvent.type(screen.getByLabelText("Password"), "b");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/entries"));
    unmount();

    replace.mockClear();
    search = new URLSearchParams({ next: "//evil.com" });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Log In"), "a");
    await userEvent.type(screen.getByLabelText("Password"), "b");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
  });

  it("explains an expired session", () => {
    search = new URLSearchParams({ expired: "1" });
    render(<LoginForm />);
    expect(screen.getByRole("alert")).toHaveTextContent(/session expired/i);
  });
});
