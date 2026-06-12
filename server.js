// EXERCISE 1 - NOTES
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const supabase = require("./supabase");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "API working" });
});

app.post("/register", async (req, res) => {
  const { email, password } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  const { data, error } = await supabase
    .from("users")
    .insert([
      {
        email,
        password: hashedPassword,
      },
    ])
    .select();

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  res.json(data);
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("email", email)
    .single();

  if (error || !data) {
    return res.status(400).json({
      error: "User not found",
    });
  }

  const isMatch = await bcrypt.compare(password, data.password);

  if (!isMatch) {
    return res.status(400).json({
      error: "Wrong password",
    });
  }

  const token = jwt.sign(
    {
      id: data.id,
      email: data.email,
    },
    process.env.JWT_SECRET
  );

  res.json({ token });
});

const auth = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header) {
    return res.status(401).json({
      error: "No token",
    });
  }

  const token = header.split(" ")[1];

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user = decoded;

    next();
  } catch {
    res.status(401).json({
      error: "Invalid token",
    });
  }
};

app.post("/notes", auth, async (req, res) => {
  const { content } = req.body;

  const { data, error } = await supabase
    .from("notes")
    .insert([
      {
        content,
        user_id: req.user.id,
      },
    ])
    .select();

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  res.json(data);
});

app.get("/notes", auth, async (req, res) => {
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("user_id", req.user.id);

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  res.json(data);
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});

// EXERCISE 2 - BOOKMARKS


app.post("/bookmarks", auth, async (req, res) => {
  const { title, url } = req.body;

  const { data, error } = await supabase
    .from("bookmarks")
    .insert([
      {
        title,
        url,
        user_id: req.user.id,
      },
    ])
    .select();

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  res.json(data);
});