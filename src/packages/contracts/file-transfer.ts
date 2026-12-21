import { z } from 'zod';
import type { TaskSnapshot } from './index';
export interface TransferFile {path:string;kind:'file'|'directory'|'link'|'other';size:number;modified:number;hash?:string}
export interface TransferInfo {transport:'ssh'|'ftp'|'s3';path:string;file?:TransferFile}
const path=z.string().min(1).max(4096).refine(value=>!/[\x00-\x1f\x7f]/.test(value));
const destination={connectionId:z.string().uuid(),remotePath:path};
const remoteRequest=z.object({...destination,direction:z.literal('upload'),sourceConnectionId:z.string().uuid(),sourcePath:path}).strict();
export const transferRequestSchema=z.union([
 z.object({...destination,direction:z.enum(['upload','download']),pathGrantId:z.string().uuid()}).strict(),
 remoteRequest
]);
export type TransferRequest=z.infer<typeof transferRequestSchema>;
// Only the main process supplies the reviewed snapshots to the protocol host.
const snapshot=z.object({size:z.number().int().nonnegative(),modified:z.number(),hash:z.string().regex(/^[a-f0-9]{64}$/).optional()}).strict();
export const remoteCopySchema=remoteRequest.extend({
 idempotencyKey:z.string().uuid(),expectedSource:snapshot,expectedTarget:snapshot.optional()
});
export type RemoteCopy=z.infer<typeof remoteCopySchema>;
export const conflictActionSchema=z.enum(['replace','newer','keep-both','rename','skip','cancel']);
export type ConflictAction=z.infer<typeof conflictActionSchema>;
export interface TransferConflict {id:string;direction:'upload'|'download';source:TransferFile;target:TransferFile;canReplace:boolean}
export type TransferPreparation={kind:'started';task:TaskSnapshot}|{kind:'conflict';conflict:TransferConflict}|{kind:'skipped'|'cancelled'};
