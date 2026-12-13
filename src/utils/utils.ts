import { Files } from '../models/global';

/** Raw file entry from UNPKG `?meta` (legacy nested tree or current flat MIME list). */
export type UnpkgMetaFile = {
  path: string;
  type?: string;
  size?: number;
  integrity?: string;
  lastModified?: string;
  extname?: string;
  files?: UnpkgMetaFile[];
};

/**
 * UNPKG `?meta` used to return a nested tree (`type: 'file' | 'directory'`).
 * The current API returns a flat list whose `type` is a MIME type (e.g. `text/javascript`).
 * DirectoryTrees only renders `file` / `directory`, so nest the new shape into that tree.
 */
export function toNestedFiles(files: UnpkgMetaFile[] = []): Files[] {
  if (files.length === 0) return [];
  const isLegacy = files.some((file) => file.type === 'file' || file.type === 'directory');
  if (isLegacy) {
    return files as Files[];
  }

  const root: Files[] = [];
  const dirs = new Map<string, Files>();

  const childrenOf = (dirPath: string): Files[] => {
    if (!dirPath || dirPath === '/') return root;
    const existing = dirs.get(dirPath);
    if (existing) return existing.files!;

    const slash = dirPath.lastIndexOf('/');
    const parentPath = slash <= 0 ? '/' : dirPath.slice(0, slash);
    const dir: Files = {
      path: dirPath,
      type: 'directory',
      extname: '',
      integrity: '',
      lastModified: '',
      size: 0,
      files: [],
    };
    dirs.set(dirPath, dir);
    childrenOf(parentPath).push(dir);
    return dir.files!;
  };

  files.forEach((file) => {
    if (!file.path) return;
    const path = file.path.startsWith('/') ? file.path : `/${file.path}`;
    const slash = path.lastIndexOf('/');
    const dirPath = slash <= 0 ? '/' : path.slice(0, slash);
    const name = path.slice(slash + 1);
    const dot = name.lastIndexOf('.');
    childrenOf(dirPath).push({
      path,
      type: 'file',
      extname: dot > 0 ? name.slice(dot + 1) : '',
      integrity: file.integrity || '',
      lastModified: file.lastModified || '',
      size: file.size || 0,
    });
  });

  return root;
}

// 拼接url参数
export function splitUrl(url: string, options: { [x: string]: any }) {
  let urlNew = url;
  const paramsArray: string[] = [];
  // Object.keys(options).forEach(key => paramsArray.push(key + '=' + options[key]));
  Object.keys(options).forEach((key) => paramsArray.push(`${key}=${options[key]}`));
  if (Object.keys(options).length === 0) {
    return url;
  }
  if (/\?/.test(urlNew) === false) {
    urlNew = `${urlNew}?${paramsArray.join('&')}`;
  } else {
    urlNew += `&${paramsArray.join('&')}`;
  }
  return urlNew;
}

export function nameSort(data: Files[] = [], resule: Files[] = []) {
  let dirs: Files[] = [];
  let files: Files[] = [];
  data.forEach((item) => {
    if (item.type === 'directory') {
      dirs.push(item);
    } else if (item.type === 'file') {
      files.push(item);
    }
  });
  dirs = dirs.sort((a, b) => {
    return a.path.replace(/^\//, '').localeCompare(b.path.replace(/^\//, ''));
  });
  files = files.sort((a, b) => {
    return a.path.replace(/^\//, '').localeCompare(b.path.replace(/^\//, ''));
  });
  return [...dirs, ...files];
}

export function dataFilesSort(files: Files[] = [], resule: Files[] = []) {
  resule = nameSort(files);
  resule = resule.map<Files>((file) => {
    if (file.files) {
      file.files = dataFilesSort(file.files);
    }
    return file;
  });
  return resule;
}
