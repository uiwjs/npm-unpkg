import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import Menu from '@uiw/react-menu';
import Icon from '@uiw/react-icon';
import Tag from '@uiw/react-tag';
import Loader from '@uiw/react-loader';
import { NavLink, useLocation } from 'react-router-dom';
import { RootState } from '../../models';
import { Files } from '../../models/global';
import styles from './DirectoryTrees.module.less';
import { ReactComponent as MarkdownIcon } from './icons/markdown.svg';
import { ReactComponent as TypescriptIcon } from './icons/typescript.svg';
import { ReactComponent as CssIcon } from './icons/css3.svg';
import { ReactComponent as JavascriptIcon } from './icons/javascript.svg';
import { ReactComponent as JsonIcon } from './icons/json.svg';
import { ReactComponent as JavascriptMapIcon } from './icons/javascript.map.svg';
import { ReactComponent as ReactIcon } from './icons/react.svg';
import { ReactComponent as LicenseIcon } from './icons/license.svg';
import { ReactComponent as HtmlIcon } from './icons/html5.svg';

const prettyBytes = (num: number, precision = 3, addSpace = true) => {
  const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  if (Math.abs(num) < 1) return num + (addSpace ? ' ' : '') + UNITS[0];
  const exponent = Math.min(Math.floor(Math.log10(num < 0 ? -num : num) / 3), UNITS.length - 1);
  const n = Number(((num < 0 ? -num : num) / 1000 ** exponent).toPrecision(precision));
  return (num < 0 ? '-' : '') + n + (addSpace ? ' ' : '') + UNITS[exponent];
};

type FileGlyph = React.FunctionComponent<React.SVGProps<SVGSVGElement>>;

const FILE_ICONS: { test: RegExp; Icon: FileGlyph }[] = [
  { test: /\.js\.map$/i, Icon: JavascriptMapIcon },
  { test: /\.(js|mjs)$/i, Icon: JavascriptIcon },
  { test: /\.jsx$/i, Icon: ReactIcon },
  { test: /\.(ts|tsx)$/i, Icon: TypescriptIcon },
  { test: /\.json$/i, Icon: JsonIcon },
  { test: /\.md$/i, Icon: MarkdownIcon },
  { test: /license$/i, Icon: LicenseIcon },
  { test: /\.(css|styl|less)$/i, Icon: CssIcon },
  { test: /\.(html|htm)$/i, Icon: HtmlIcon },
];

function FileTypeIcon({ filename }: { filename: string }) {
  const Glyph = FILE_ICONS.find((item) => item.test.test(filename.toLocaleLowerCase()))?.Icon;
  if (Glyph) {
    return <Glyph className={styles.fileIcon} />;
  }
  return <Icon type="file-text" />;
}

function MeunItemView(props: { path?: string; filepath?: string; size?: number } = {}) {
  const filename = (props.filepath || '').replace(/^\//, '');
  return useMemo(
    () => (
      <li>
        <NavLink
          to={`/pkg/${props.path}`}
          title={props.filepath}
          className={({ isActive }) => ['w-menu-item', isActive ? 'active' : null].filter(Boolean).join(' ')}
        >
          <span className={`w-icon w-icon-middle w-menu-item-icon ${styles.fileIconWrap}`}>
            <FileTypeIcon filename={filename} />
          </span>
          <div className="w-menu-item-text w-menu-item-multiline">{filename}</div>
          <Tag color="#e0e0e0" title={(props.size && prettyBytes(props.size)) || ''} className={styles.tags} />
        </NavLink>
      </li>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.path, props.size, props.filepath],
  );
}

export default function DirectoryTrees() {
  const location = useLocation();
  const { loading, files, pkgname } = useSelector(({ global, loading }: RootState) => ({
    loading: loading.effects.global.getDirectoryTrees,
    files: global.files,
    pkgname: global.pkgname,
  }));

  const pathname = location.pathname.replace(new RegExp(`/pkg/${pkgname}/file`), '');

  function renderMenuItem(data: Files[] = [], menuItems: any = []) {
    data.forEach((item, idx) => {
      if (item.type === 'directory') {
        const collapse = new RegExp(`^${item.path}`).test(pathname);
        menuItems.push(
          <Menu.SubMenu
            key={idx + item.path}
            icon="folder"
            overlayProps={{
              isOpen: collapse,
            }}
            style={{ color: '#1d64ce' }}
            text={item.path.replace(/^\//, '').replace(/(.+?).\//g, '')}
          >
            {renderMenuItem(item.files)}
          </Menu.SubMenu>,
        );
      } else if (item.type === 'file') {
        const filename = item.path.replace(/(.+?)\//g, '');
        menuItems.push(
          <MeunItemView key={idx} path={`${pkgname}/file${item.path}`} filepath={filename} size={item.size} />,
        );
      }
    });
    return menuItems;
  }
  return (
    <Loader loading={loading} style={{ width: '100%' }}>
      <Menu theme="light" bordered={false}>
        {renderMenuItem(files)}
      </Menu>
    </Loader>
  );
}
