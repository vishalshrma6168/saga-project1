const express=require("express")
const router=express.Router()

const authMiddleware=require("../middlewares/authMiddleware")
const {createTodo,getTodos, deleteTodo, updateTodo}=require("../controllers/todocontroller")


// all routes are protected
router.use(authMiddleware)
router.post("/create",createTodo)
router.get("/get",getTodos)
router.delete("/:id",deleteTodo)
router.post("/:id",updateTodo)



module.exports=router;