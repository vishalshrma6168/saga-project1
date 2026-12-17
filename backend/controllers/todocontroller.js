const Todo = require("../models/Todo");

const isBadRequestError = (err) =>
    err.name === "CastError" || err.name === "ValidationError";

const sendError = (res, err) => {
    res.status(isBadRequestError(err) ? 400 : 500).json({
        message: err.message
    });
};

// create todo
exports.createTodo = async (req, res) => {
    try {
        const { title, description } = req.body;
        if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({ message: "todo title is required" });
        }

        const todo = await Todo.create({
            title: title.trim(),
            description,
            user: req.user
        });

        return res.status(201).json({
            message: "todo created successfully",
            todo
        });
    } catch (err) {
        return sendError(res, err);
    }
};

// get all todos
exports.getTodos = async (req, res) => {
    try {
        const todos = await Todo.find({ user: req.user }).sort({ createdAt: -1 });
        return res.status(200).json({ total: todos.length, Todos: todos });
    } catch (err) {
        return sendError(res, err);
    }
};
// delete todo
exports.deleteTodo = async (req, res) => {
    try {
        const todo = await Todo.findOneAndDelete({
            _id: req.params.id,
            user: req.user
        });
        if (!todo) {
            return res.status(404).json({ message: "todo not found" });
        }
        return res.status(200).json({ message: "todo deleted successfully", todo });
    } catch (err) {
        return sendError(res, err);
    }
};


// update todo

exports.updateTodo = async (req, res) => {
    try {
        const { title, description, completed } = req.body;
        const updates = {};

        if (title !== undefined) {
            if (typeof title !== "string" || !title.trim()) {
                return res.status(400).json({ message: "todo title cannot be empty" });
            }
            updates.title = title.trim();
        }
        if (description !== undefined) updates.description = description;
        if (completed !== undefined) {
            if (typeof completed !== "boolean") {
                return res.status(400).json({ message: "completed must be a boolean" });
            }
            updates.completed = completed;
        }
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: "provide at least one field to update" });
        }

        const todo = await Todo.findOneAndUpdate(
            { _id: req.params.id, user: req.user },
            { $set: updates },
            { new: true, runValidators: true }
        );
        if (!todo) {
            return res.status(404).json({ message: "todo not found" });
        }

        return res.status(200).json({ message: "todo updated successfully", todo });
    } catch (err) {
        return sendError(res, err);
    }
};
