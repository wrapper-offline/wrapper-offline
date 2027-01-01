import directories from "../../storage/directories";
import Database, { generateId } from "../../storage/database";
import fs from "fs";
import { join } from "path";
import Parse from "../utils/movieParser.js";
import Settings from "../../storage/settings";

export interface Movie {
	id: string,
	duration: string,
	date: string,
	title: string,
	description: string,
	sceneCount: number,
	watermark?: string,
	folder?: string,
};

const API_SERVER = `${process.env.API_SERVER_HOST}:${process.env.API_SERVER_PORT}`;

export default class MovieModel {
	static folder = directories.saved;

	static list(folderId?:string): Movie[] {
		let movies = Database.select("movies");
		if (folderId) {
			movies = movies.filter(m => m.folder == folderId);
		} else {
			movies = movies.filter(m => !m.folder);
		}
		return movies;
	}

	/**
	 * packs a movie into a zip to be loaded by the videomaker
	 * @param id movie id
	 * @throws {RangeError} movvie no etscisting
	 * @returns zip file containing the movie
	 */
	static async packMovie(id:string): Promise<Buffer> {
		if (!this.exists(id)) {
			throw new RangeError("THE MOVIE DOESN'T EXIST SHIT FOR BRAINS");
		} 
		const filepath = join(this.folder, id);
		const xml = fs.readFileSync(filepath + ".xml");
		const thumbPath = filepath + ".png";
		let thumbnail:Buffer | undefined;
		if (fs.existsSync(thumbPath)) {
			thumbnail = fs.readFileSync(thumbPath);
		}
		const zipped = await Parse.pack(xml, thumbnail);
		return zipped;
	}

	/**
	 * returns a movie thumbnail stream
	 * @param id movie id
	 * @throws {RangeError} the thumbnail file doesn't exist
	 */
	static thumb(id:string) {
		const filepath = join(this.folder, `${id}.png`);
		if (fs.existsSync(filepath)) {
			return fs.createReadStream(filepath);
		}
		throw new RangeError("ummmmm uhh ummmmmmm");
	}

	/**
	 * checks if a movie exists
	 * @param id movie id
	 * @returns whether it exists or not
	 */
	static exists(id:string): boolean {
		return Database.exists("movies", id);
	}

	/**
	 * deletes a movie do i really have to explain this to you
	 * @param id movie id
	 * @throws {RangeError} if it doesn't exist
	 */
	static delete(id:string): Promise<void> {
		return new Promise((resolve, _reject) => {
			Database.delete("movies", id);
			fs.unlinkSync(join(this.folder, id + ".xml"));
			fs.unlinkSync(join(this.folder, id + ".png"));
			resolve();
		});
	}

	/**
	 * assigns a watermark to a movie
	 * @param mId movie id
	 * @param wId watermark id
	 * @throws {RangeError} movie does not exist
	 */
	static setWatermark(mId:string, wId?:string) {
		return Database.update("movies", mId, { watermark: wId });
	}

	/**
	 * what do you think
	 * @param xml the movie xml
	 * @param thumb movie thumbnail in .png format
	 * @param id movie id, if overwriting an old one
	 * @param saveAsStarter
	 * @throws {RangeError} four, oh, four. ohhh, four....
	 * @returns movie id
	 */
	static async save(
		xml: Buffer,
		thumbnail: Buffer | void,
		id: string,
		saveAsStarter: boolean
	): Promise<string> {
		const newMovie = typeof id == "undefined";
		if (!newMovie && !this.exists(id)) {
			throw new RangeError("Movie does not exist");
		}
		id ||= generateId();

		if (thumbnail) {
			fs.writeFileSync(join(this.folder, id + ".png"), thumbnail);
		}
		fs.writeFileSync(join(this.folder, id + ".xml"), xml);

		const meta = await this.extractMeta(id);
		const properties:Movie = {
			id: id,
			duration: meta.durationString,
			date: meta.date.toISOString(),
			title: meta.title,
			description: meta.title,
			sceneCount: meta.sceneCount,
		};
		if (Settings.defaultWatermark != "none") {
			properties.watermark = Settings.defaultWatermark;
		}
		if (newMovie && saveAsStarter) {
			properties.folder = "starters";
		}
		try {
			Database.update("movies", id, properties);
		} catch (e) {
			Database.insert("movies", properties);
		}
		return id;
	}

	/**
	 * unpacks a movie zip
	 * @param body zip containing the movie and its assets
	 * @param isStarter is the movie being uploaded as a starter
	 * @throws {RangeError} if it doesn't exist
	 * @returns movie id
	 */
	static upload(body:Buffer, isStarter = false): Promise<string> {
		return new Promise(async (resolve, _reject) => {
			const id = generateId();
			const [xml, thumb] = await Parse.unpack(body);
			fs.writeFileSync(join(this.folder, id + ".xml"), xml);
			fs.writeFileSync(join(this.folder, id + ".png"), thumb);
			this.extractMeta(id).then((meta) => {
				const properties:Movie = {
					id,
					duration: meta.durationString,
					date: meta.date.toISOString(),
					title: meta.title,
					description: meta.description,
					sceneCount: meta.sceneCount,
				};
				if (isStarter) {
					properties.folder = "starters"
				}

				Database.insert("movies", properties);
				resolve(id);
			});
		});
	}

	/**
	 * extracts audio information from a movie xml
	 * @param id movie id
	 * @throws {RangeError} if it doesn't exist
	 * @returns list of objects representing audio clips and how they
	 * should be played
	 */
	static async extractAudioTimes(id:string): Promise<{
		filepath: string,
		start: number,
		stop: number,
		trimStart: number,
		trimEnd: number,
		fadeIn: {
			duration: number;
			vol: number;
		},
		fadeOut: {
			duration: number;
			vol: number;
		}
	}[]> {
		if (!this.exists(id)) {
			throw new RangeError("Movie does not exist");
		}
		const filepath = join(this.folder, `${id}.xml`);
		const xml = fs.readFileSync(filepath);
		const audio = await Parse.extractAudioTimes(xml);
		return audio;
	}

	/**
	 * Gets movie metadata from an XML.
	 * @param id movie id
	 * @throws {RangeError} if it doesn't exist
	 * @returns movie information 
	 */
	static async extractMeta(id:string): Promise<{
		date: Date,
		durationString: string,
		duration: number,
		sceneCount: number,
		title: string,
		tags: string[],
		description: string,
		id: string
	}> {
		const filepath = join(this.folder, `${id}.xml`);
		if (!fs.existsSync(filepath)) {
			throw new RangeError("Movie does not exist");
		}
		const buffer = fs.readFileSync(filepath);

		// TODO rewrite this
		let title = buffer.subarray(
			buffer.indexOf("<title>") + 16,
			buffer.indexOf("]]></title>")
		).toString().trim();
		if (title.length == 0) {
			title = "Untitled";
		}
		let tags = buffer.subarray(
			buffer.indexOf("<tag>") + 14,
			buffer.indexOf("]]></tag>")
		).toString().split(",").map(t => t.trim());
		let description = buffer.subarray(
			buffer.indexOf("<desc>") + 15,
			buffer.indexOf("]]></desc>")
		).toString().trim();

		// get the duration string
		const durBeg = buffer.indexOf('duration="') + 10;
		const duration = Number.parseFloat(buffer.subarray(
			durBeg,
			buffer.indexOf('"', durBeg)
		).toString().trim());
		const min = ('' + ~~(duration / 60)).padStart(2, '0');
		const sec = ('' + ~~(duration % 60)).padStart(2, '0');
		const durationStr = `${min}:${sec}`;

		let count = 0;
		let pos = buffer.indexOf('<scene id=');
		while (pos > -1) {
			count++;
			pos = buffer.indexOf('<scene id=', pos + 10);
		}

		return {
			id,
			duration,
			title,
			tags,
			description,
			date: fs.statSync(filepath).mtime,
			durationString: durationStr,
			sceneCount: count,
		};
	}
	
	/**
	 * Gets movie metadata from an XML.
	 * @param id movie id
	 * @throws {RangeError} if it doesn't exist
	 * @returns movie information 
	 */
	static async updateMeta(id:string, {
		title,
		description,
		tags
	}: { title:string, description:string, tags:string }): Promise<void> {
		const filepath = join(this.folder, `${id}.xml`);
		if (!fs.existsSync(filepath)) {
			throw new RangeError("Movie does not exist");
		}
		const buffer = fs.readFileSync(filepath);

		

		
	}

	static meta2Xml(v:Movie) {
		v.title = (v.title || "").replace(/"/g, "&quot;");
		const xml = `<movie id="${v.id}" enc_asset_id="${v.id}" numScene="${v.sceneCount}" title="${v.title}" thumbnail_url="${API_SERVER}/file/movie/thumb/${v.id}"><tags></tags></movie>`;
		return xml;
	}
};
