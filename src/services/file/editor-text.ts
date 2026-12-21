import { remoteTextLimit } from '../../packages/contracts';
import { AppError } from '../../packages/core/errors';

export function checkEditorSize(bytes:number){
 if(bytes>remoteTextLimit)throw new AppError('FILE_LIMIT','远程编辑仅支持不超过 4 MiB 的 UTF-8 文本，请使用“打开方式”或“下载”。');
}

export function editorText(data:Buffer){
 checkEditorSize(data.length);
 if(data.includes(0))throw new AppError('FILE_BINARY','此文件不是文本文件，请使用“打开方式”或“下载”。');
 const content=data.toString('utf8');
 if(!Buffer.from(content,'utf8').equals(data))throw new AppError('FILE_ENCODING','文件不是有效 UTF-8，无法安全编辑。');
 return content;
}
