const User = require('../models/User');
const Todo = require('../models/Todo');
const bcrypt = require('bcryptjs');

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role || 'user',
    createdAt: user.createdAt,
});

exports.listUsers = async (req, res) => {
    try {
        const users = await User.find({ role: { $ne: 'admin' } })
            .select('name email role createdAt')
            .sort({ createdAt: -1 });
        return res.json({ total: users.length, users: users.map(publicUser) });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
};

exports.updateUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const updates = {};
        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({ message: 'Name cannot be empty' });
            }
            updates.name = name.trim();
        }
        if (email !== undefined) {
            if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
                return res.status(400).json({ message: 'Enter a valid email address' });
            }
            updates.email = email.trim().toLowerCase();
        }
        if (password !== undefined) {
            if (typeof password !== 'string' || password.length < 6) {
                return res.status(400).json({ message: 'Password must be at least 6 characters' });
            }
            updates.password = await bcrypt.hash(password, 10);
        }
        if (!Object.keys(updates).length) {
            return res.status(400).json({ message: 'Provide at least one field to update' });
        }

        const user = await User.findOneAndUpdate(
            { _id: req.params.id, role: { $ne: 'admin' } },
            { $set: updates },
            { new: true, runValidators: true }
        ).select('name email role createdAt');
        if (!user) return res.status(404).json({ message: 'User not found' });
        return res.json({ message: 'User updated successfully', user: publicUser(user) });
    } catch (err) {
        if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid user id' });
        if (err.code === 11000) return res.status(409).json({ message: 'That email is already in use' });
        return res.status(500).json({ message: err.message });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findOneAndDelete({
            _id: req.params.id,
            role: { $ne: 'admin' },
        });
        if (!user) return res.status(404).json({ message: 'User not found' });
        await Todo.deleteMany({ user: user._id });
        return res.json({ message: 'User and their todos were deleted' });
    } catch (err) {
        if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid user id' });
        return res.status(500).json({ message: err.message });
    }
};
