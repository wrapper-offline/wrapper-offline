import { existsSync, mkdirSync } from "fs";
import { join } from "path";

class DirUtil {
	private static _instance:DirUtil;

	constructor() {
		const requiredPaths = [
			this.userData,
			this.asset,
			this.cache,
			this.export,
			this.log,
			this.saved,
		];
		for (const p of requiredPaths) {
			if (!existsSync(p)) {
				mkdirSync(p);
			}
		}
	}

	static get instance() {
		if (!DirUtil._instance) {
			DirUtil._instance = new DirUtil();
		}
		return DirUtil._instance;
	}

	get userData() {
		if (process.versions.hasOwnProperty("electron")) {
			const { app } = require("electron");
			return app.getPath("userData");
		}
		return join(__dirname, "../../", process.env.USERDATA_DIR as string);
	}

	get static() {
		return join(__dirname, "../resources/static");
	}

	get asset() {
		return join(this.userData, process.env.ASSET_FOLDER as string);
	}

	get cache() {
		return join(this.userData, process.env.CACHE_FOLDER as string);
	}

	get export() {
		return join(this.userData, process.env.EXPORT_FOLDER as string);
	}

	get log() {
		return join(this.userData, process.env.LOG_FOLDER as string);
	}

	get saved() {
		return join(this.userData, process.env.SAVED_FOLDER as string);
	}

	get store() {
		return join(this.static, process.env.STORE_URL as string);
	}
}

export default DirUtil.instance;
