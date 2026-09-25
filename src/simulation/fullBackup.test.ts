import {describe,expect,it} from 'vitest';
import {BACKUP_SCHEMA,BACKUP_VERSION,backupFilename,parseWorkspaceBackup,summariseBackup,type WorkspaceBackup} from './fullBackup';

const valid=():WorkspaceBackup=>({
 schema:BACKUP_SCHEMA,version:BACKUP_VERSION,createdAt:'2026-09-24T10:00:00.000Z',
 app:{buildId:'1.0.0-beta.1+abc',origin:'https://example.invalid'},
 local:{'nexus.board.saved.v1':'{"version":1}','nexus.phase2.bundle.v1':'{}'},
 databases:{'nexus.content.v1':{version:1,stores:{content:{keyPath:'id',autoIncrement:false,keys:['library'],values:[{id:'library'}]}}}},
});

describe('workspace backup validation',()=>{
 it('accepts a well-formed backup',()=>{
  expect(parseWorkspaceBackup(JSON.stringify(valid())).app.buildId).toBe('1.0.0-beta.1+abc');
 });
 it('rejects text that is not JSON',()=>{
  expect(()=>parseWorkspaceBackup('not json')).toThrow(/not readable JSON/);
 });
 it('rejects another application’s JSON',()=>{
  expect(()=>parseWorkspaceBackup('{"schema":"something.else"}')).toThrow(/not a Battleground Builder backup/);
 });
 it('names the format when the version is unknown',()=>{
  const future={...valid(),version:99 as unknown as typeof BACKUP_VERSION};
  expect(()=>parseWorkspaceBackup(JSON.stringify(future))).toThrow(/format 99/);
 });
 it('rejects a backup whose keys and values disagree',()=>{
  const broken=valid();
  broken.databases['nexus.content.v1'].stores.content.keys=[];
  expect(()=>parseWorkspaceBackup(JSON.stringify(broken))).toThrow(/incomplete/);
 });
 it('rejects a non-text settings value rather than writing it back',()=>{
  const broken=valid();
  (broken.local as Record<string,unknown>)['nexus.board.saved.v1']={};
  expect(()=>parseWorkspaceBackup(JSON.stringify(broken))).toThrow(/not readable text/);
 });
 it('rejects a missing databases section',()=>{
  const broken=valid();
  delete (broken as Partial<WorkspaceBackup>).databases;
  expect(()=>parseWorkspaceBackup(JSON.stringify(broken))).toThrow(/missing its saved records/);
 });
 it('survives a full round trip through JSON',()=>{
  const parsed=parseWorkspaceBackup(JSON.stringify(valid()));
  expect(parseWorkspaceBackup(JSON.stringify(parsed))).toEqual(parsed);
 });
});

describe('workspace backup summary',()=>{
 it('counts keys, databases and records',()=>{
  const summary=summariseBackup(valid(),1234);
  expect(summary).toMatchObject({localKeys:2,databases:1,records:1,bytes:1234});
 });
 it('counts board entries separately so the panel can name them',()=>{
  expect(summariseBackup(valid(),0).boards).toBe(1);
 });
 it('dates the filename so backups do not overwrite each other',()=>{
  expect(backupFilename(new Date('2026-09-24T22:10:00Z'))).toBe('battleground-builder-backup-2026-09-24.json');
 });
});
