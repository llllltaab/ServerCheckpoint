let plants = [
    { id: 1, name: "Snake Plant", type: "Succulent", sunlight: "Low", watered: true },
    { id: 2, name: "Pothos", type: "Vine", sunlight: "Medium", watered: false },
    { id: 3, name: "Monstera", type: "Tropical", sunlight: "Medium", watered: true },
    { id: 4, name: "Cactus", type: "Succulent", sunlight: "High", watered: false },
];

let nextId = 5;



let careNotes = [
    { id: 1, plantId: 1, note: "Needs water every 2 weeks." },
    { id: 2, plantId: 1, note: "Tolerates low light well." },
    { id: 3, plantId: 3, note: "Loves humidity." },
];

let nextNoteId = 4;


const express = require("express");
const app = express();

app.use(express.json());


app.use((req, res, next) => {
    console.log(`${req.method} --- ${req.originalUrl}`);

    next();
})

// If the logging middleware is below the routes, it may not run for those routes.
// Express runs middleware from top to bottom.
// If a route sends a response before reaching the logger, the request stops there.
// So the logger should be above the routes if you want it to run on every request.


function validationMidd(req, res, next) {
    const { name, type, sunlight } = req.body;

    if (!name || !type || !sunlight) {
        return res.status(400).json({ error: "all the properties are required" });
    }

    next();
}

// A good reason to have middleware for POST routes is to check the request before creating anything.
// It keeps the route cleaner because the validation logic is separated.
// If required data is missing, the middleware can stop the request early with a 400 response.
// That way, the actual POST route only runs when the request body is valid.


// The request gets stuck and never finishes.
// Express will not move to the next route or middleware.
// The client will keep waiting for a response until it eventually times out.
// Middleware must either call next() or send a response.



app.get("/api/plants", (req, res, next) => {
    try {
        const { type } = req.query;

/*
Req.params is used when the value is part of the URL path, usually when you want one specific 
item, like /users/5 where 5 is the user id. Req.query is used when the value comes after the 
question mark in the URL, usually for filtering, searching, or sorting, like /users?active=true 
where active=true tells the server to only show active users.
 */

        if (type) {
            const filtered = plants.filter(({ type: plantType }) => {
                return type.toLowerCase() === plantType.toLowerCase();
            })

            return res.status(200).json(filtered);
        }

        res.status(200).json(plants);
    } catch (error) {
        next(error);
    }
})


app.get("/api/plants/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);

// req.params.id is always a string because it comes from the URL.
// The plant's id in the array is usually a number.
// We wrap req.params.id in Number() so both values have the same type before comparing.

        const matched = plants.find(({ id: plantId }) => {
            return id === plantId;
        })

        await new Promise((resolve) => {
            setTimeout(() => {
                resolve();
            }, 500)
        })


// If you remove await from in front of delay, the route will not wait for the delay to finish.
// The delay function will start, but the code after it will run immediately.
// That means the response gets sent right away.
// So it does not work the same way if the goal is to pause before sending the response.

        if (!matched) {
            return res.status(404).json({ error: "No plant exists with that id" })
        }

        res.status(200).json(matched);
    } catch (error) {
        next(error)
    }
})


app.post("/api/plants", validationMidd, (req, res, next) => {
    try {
        const { name, type, sunlight } = req.body;

        const newPlant = {
            id: nextId,
            name,
            type,
            sunlight,
            watered: true
        }

        plants.push(newPlant);
        nextId++;

        res.status(201).json(newPlant);
    } catch (error) {
        next(error);
    }
})


app.patch("/api/plants/:id", (req, res, next) => {
    try {
        const id = Number(req.params.id);

        const matched = plants.find(({ id: plantId }) => {
            return id === plantId;
        })

        if (!matched) return res.status(404).json({ error: "Incorrect information" });

        Object.assign(matched, req.body);

// PATCH copies only the fields that the user wants to update.
// It does not replace the whole plant because the user may only send one or two fields.
// For example, if the user only sends { watered: true }, we should update watered
// and keep the plant's id, name, type, and sunlight the same.

        res.status(200).json(matched);
    } catch (error) {
        next(error);
    }
})


app.delete("/api/plants/:id", (req, res, next) => {
    try {
        const id = Number(req.params.id);

        const index = plants.findIndex(({ id: plantId }) => {
            return id === plantId;
        })

        if (index === -1) return res.status(404).json({ error: "No plant with that id exists" });

        plants = plants.filter((plant, i) => {
            return i !== index;
        })

        res.sendStatus(204);
    } catch (error) {
        next(error);
    }
})


// 404 means not found.
// Use 404 when the plant with that id does not exist.
// 204 means success, but no content to send back.
// Use 204 after successfully deleting a plant.
// The delete worked, but we do not need to send the deleted plant back.



app.get("/api/plants/:plantId/notes", (req, res, next) => {
    try {
        const plantId = Number(req.params.plantId);

        const matched = plants.find(({ id }) => {
            return plantId === id;
        })

        if (!matched) return res.status(404).json({ error: "Plant with this id does not exist" });

        const filteredNotes = careNotes.filter(({ plantId: id }) => {
            return id === plantId;
        })

        res.status(200).json(filteredNotes);
    } catch (error) {
        next(error);
    }
})


// :plantId represents the specific plant id from the URL.
// It is a param because that value changes depending on the plant.
// notes is not a param because it is a fixed part of the route.
// It tells the server that we are working with care notes.


app.post("/api/plants/:plantId/notes", (req, res, next) => {
    try {
        const plantId = Number(req.params.plantId);

        const matched = plants.find(({ id }) => {
            return plantId === id;
        })

        if (!matched) return res.status(404).json({ error: "Plant with this id does not exist" });

        const { note } = req.body;

        if (!note) return res.status(400).json({ error: "note property is required" });

        const newCareNote = {
            id: nextNoteId,
            plantId,
            note
        }

        careNotes.push(newCareNote);
        nextNoteId++;

        res.status(201).json(newCareNote);
    } catch (error) {
        next(error);
    }
})


app.delete("/api/notes/:id", (req, res, next) => {
    try {
        const id = Number(req.params.id);

        const index = careNotes.findIndex(({ id: ObjId }) => {
            return id === ObjId;
        })

        if (index === -1) return res.status(404).json({ error: "No note with that id exists" });


        careNotes = careNotes.filter((note, i) => {
            return i !== index;
        })

        res.sendStatus(204);
    } catch(error) {
        next(error);
    }
})

// This route starts with /api/notes because we are deleting a note directly.
// The :id belongs to the note itself, not to a plant.
// We do not need /api/plants here because we are not deleting a plant.
// We are working with the notes resource, so the route belongs under /api/notes.


app.use((error, req, res, next) => {
    console.log(error.message);

    res.status(500).json({error: "something went wrong"})
})


// Express knows it is an error-handling middleware because it has 4 parameters.
// The first parameter is the error object.
// Normal middleware has req, res, next.
// Error middleware has error, req, res, next.
// When you call next(error), Express skips normal middleware and looks for middleware with 4 parameters.


app.listen(8080, () => {
    console.log("Server is Running")
})