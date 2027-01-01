import AdmZip from "adm-zip";
import fs from "fs";
import httpz from "@octanuary/httpz";
import Database from "../../storage/database.js";
import MovieModel from "../models/movie.js";

const group = new httpz.Group();

/*
redirects
*/
// go_full (tutorial)
group.route("*", /\/videomaker\/full\/(\w+)\/tutorial$/, (req, res) => {
	const theme = req.matches[1];
	res.redirect(`/go_full?tray=${theme}&tutorial=0`);
});
// video list
group.route("GET", "/dashboard/videos", (_req, res) => {
	res.redirect("/videos");
});

/*
thumbs
*/
group.route("*", /\/file\/movie\/thumb\/([^/]+)$/, (req, res) => {
	const id = req.matches[1];

	try {
		const readStream = MovieModel.thumb(id);
		res.setHeader("Content-Type", "image/png");
		readStream.pipe(res); 
	} catch (e) {
		if (e instanceof RangeError)
			return res.status(404).end();
		console.log(req.parsedUrl.pathname, "failed. Error:", e);
		res.status(500).end();
	}
});

/*
info
*/
group.route("GET", "/api/movie/get_info", (req, res) => {
	const id = req.query.id;
	if (!id) {
		return res.status(400).json({ msg:"Movie ID missing." });
	}

	try {
		const movie = Database.get("movies", id);
		res.json(movie);
	} catch (e) {
		if (e instanceof RangeError)
			return res.status(404).json({ msg:"movie not found" });
		res.status(500).json({ msg:"error occurred" })
	}
});

group.route("POST", "/api/movie/update", (req, res) => {
	const id = req.body.data;
	if (!id) {
		return res.status(400).json({ msg:"Movie ID missing." });
	}

	try {
		const movie = Database.get("movies", id);
		res.json(movie);
	} catch (e) {
		if (e instanceof RangeError)
			return res.status(404).json({ msg:"movie not found" });
		res.status(500).json({ msg:"error occurred" })
	}
});

/*
list
*/
// movies
group.route("GET", "/api/movie/list", (req, res) => {
	const folderId:string | null = req.query.folder || null;
	const list = MovieModel.list(folderId || undefined);
	res.json(list);
});

/*
delete
*/
group.route("POST", "/api/movie/delete", async (req, res) => {
	const idField = req.body.id as string;
	if (typeof idField == "undefined") {
		return res.status(400).json({ msg:"Missing required parameters" });
	}
	const ids = idField.split(",");
	for (const id of ids) {
		try {
			await MovieModel.delete(id);
			res.log("Deleted movie #" + id);
		} catch (e) {
			if (e instanceof RangeError) {
				res.log(`Failed to delete movie #${id}: Movie does not exist`);
				res.log(`Skipping movie #${id}...`)
			}
			res.log(`Failed to delete movie #${id}: ${e}`);
			const remaining = ids.slice(id.indexOf(id));
			res.log("Stopping movie deletion! Remaining: " + JSON.stringify(remaining));
			return res.status(500).json({ msg:"Internal server error" });
		}
	}
	res.end()
});

/*
upload
*/
group.route("POST", "/api/movie/upload", (req, res) => {
	const file = req.files.import;
	const isStarter = req.body.is_starter;
	if (typeof file == "undefined") {
		return res.status(400).json({ msg:"No file." });
	}

	const path = file.filepath, buffer = fs.readFileSync(path);
	if (
		file.mimetype !== "application/x-zip-compressed" &&
		file.mimetype !== "application/zip" &&
		!buffer.subarray(0, 4).equals(
			Buffer.from([0x50, 0x4b, 0x03, 0x04])
		)
	) {
		return res.status(400).json({ msg:"Movie is not a zip." });
	}

	MovieModel.upload(buffer, isStarter).then((id) => {
		fs.unlinkSync(path);
		res.json({ id: id });
	}).catch((err) => {
		console.error("Controllers.movie#upload error:", err);
		res.status(500).json({ msg: null });
	});
});

/*
pack
*/
group.route(
	"*",
	/^\/file\/movie\/file\/([^/]+)|\/goapi\/getMovie\/$/,
	async (req, res) => {
		const isPost = req.method == "POST";
		const idField = isPost ?
			req.query.movieId :
			req.matches[1];
		if (typeof idField == "undefined") {
			return res.status(400).end("ID not specified");
		}
		const ids = idField.split(",");

		let zip = new AdmZip();
		let zipBuf:Buffer | undefined;
		for (const id of ids) {
			try {
				const zipped = await MovieModel.packMovie(id);
				if (ids.length == 1) {
					zipBuf = zipped;
					break;
				}
				zip.addFile(id + ".zip", zipped);
			} catch (e) {
				if (e instanceof RangeError) {
					return res.status(404).end("movie no existing !!");
				}
				res.log("Error packing movie #" + JSON.stringify(ids) + ": " + e);
				res.status(500).end("Internal server error");
			}
		}
		if (!zipBuf) {
			zipBuf = await zip.toBufferPromise();
		}
		if (isPost) {
			zipBuf = Buffer.concat([Buffer.alloc(1, 0), zipBuf]);
		}
		res.setHeader("Content-Type", "application/zip");
		res.end(zipBuf);
	}
);

/*
save
*/
group.route("POST", ["/goapi/saveMovie/", "/goapi/saveTemplate/"], async (req, res) => {
	const zipField = req.body.body_zip;
	if (typeof zipField == "undefined") {
		return res.status(400).end("Expected body_zip field");
	}
	const movieId = req.body.movieId;
	const thumbField = req.body.thumbnail_large;
	const trigAutosave = req.body.is_triggered_by_autosave;
	if (!thumbField) {
		if (trigAutosave && !movieId) {
			return res.end("0"); // lie
		}
		if (!trigAutosave) {
			return res.status(400).end("No is_triggered_by_autosave, expected thumbnail_large field");
		}
	}
	
	const body = Buffer.from(zipField, "base64");
	let thumb:Buffer | undefined;
	if (thumbField) {
		thumb = Buffer.from(thumbField, "base64");
	}
	// zip check
	if (!body.subarray(0, 4).equals(
		Buffer.from([0x50, 0x4b, 0x03, 0x04])
	)) {
		return res.status(400).end("body_zip is not a zip");
	}
	
	res.log(`Saving movie #${movieId || "<new movie>"}...`);

	const zip = new AdmZip(body);
	const movieXml = zip.readFile("movie.xml");
	const saveAsStarter = req.parsedUrl.pathname == "/goapi/saveTemplate/";
	try {
		if (!movieXml) {
			throw new Error("fuck");
		}
		const id = await MovieModel.save(movieXml, thumb, movieId, saveAsStarter);
		res.log("Successfully saved movie #" + id);
		res.end("0" + id);
	} catch (e) {
		if (e instanceof RangeError) {
			return res.status(404).end("Specified movie does not exist");
		}
		res.log("Error saving movie: " + e);
		res.status(500).end("Internal server error");
	}
});

export default group;
