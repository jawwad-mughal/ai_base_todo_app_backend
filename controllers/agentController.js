import Todo from "../models/Todo.js";
import { detectTodoAction } from "../utils/gemini.js";

export const handleTodoAgent = async (req, res) => {
  try {
    const { message } = req.body;

    const result = await detectTodoAction(message);
    console.log("AI Response:", result);

    const responses = [];

    for (const actionData of result.actions) {
      // CREATE
      if (actionData.action === "create" && actionData.text) {
        const todo = await Todo.create({ text: actionData.text });
        responses.push({ message: "Created", todo });
      }

      // READ
      if (actionData.action === "read") {
        let todos;

        if (actionData.searchText && actionData.searchText.trim() !== "") {
          todos = await Todo.find({
            text: { $regex: actionData.searchText, $options: "i" },
          });
        } else {
          todos = await Todo.find();
        }

        responses.push({ message: "Read", todos });
      }

      // UPDATE
      if (actionData.action === "update") {
        // 🔹 UPDATE BY ID
        if (actionData.id) {
          const updated = await Todo.findByIdAndUpdate(
            actionData.id,
            {
              ...(actionData.newText && { text: actionData.newText }),
              ...(typeof actionData.completed === "boolean" && {
                completed: actionData.completed,
              }),
            },
            { new: true },
          );

          if (updated) responses.push({ message: "Updated", updated });
        }

        // 🔹 BULK UPDATE BY SEARCH TEXT
        else if (actionData.searchText && actionData.searchText.trim() !== "") {
          // 🔥 Pehle matching todos nikaalo
          const todosToUpdate = await Todo.find({
            text: { $regex: actionData.searchText, $options: "i" },
          });

          // 🔥 Phir sab update karo
          await Todo.updateMany(
            { text: { $regex: actionData.searchText, $options: "i" } },
            {
              ...(actionData.newText && { text: actionData.newText }),
              ...(typeof actionData.completed === "boolean" && {
                completed: actionData.completed,
              }),
            },
          );

          responses.push({
            message: "Bulk Updated",
            updated: todosToUpdate,
          });
        }
      }

      // DELETE (🔥 BULK DELETE FIXED)

      if (actionData.action === "delete") {
        // 🔥 DELETE BY ID
        if (actionData.id) {
          const deleted = await Todo.findByIdAndDelete(actionData.id);
          if (deleted) responses.push({ message: "Deleted", deleted });
        }

        // 🔥 DELETE BY SEARCH TEXT
        else if (actionData.searchText && actionData.searchText.trim() !== "") {
          const todosToDelete = await Todo.find({
            text: { $regex: actionData.searchText, $options: "i" },
          });

          await Todo.deleteMany({
            text: { $regex: actionData.searchText, $options: "i" },
          });

          responses.push({
            message: "Bulk Deleted",
            deleted: todosToDelete,
          });
        }

        // 🔥 DELETE ALL (NEW FIX)
        else {
          const allTodos = await Todo.find();

          await Todo.deleteMany({}); // delete everything

          responses.push({
            message: "All Todos Deleted",
            deleted: allTodos,
          });
        }
      }
    }

    return res.json({ results: responses });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
};
