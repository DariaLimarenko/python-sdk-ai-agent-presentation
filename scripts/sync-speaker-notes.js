import notes from '../src/data/notes.js';
import {writeFile} from 'node:fs/promises';
const titles=['Python SDK AI-agent','Команда','Контекст','Архитектура','Стек','Разработка','Приложение','DAG и восстановление','Память','HTTP','Модели','Исследование','SDK','Заключение'];
const text='# Заметки докладчика\n\nОриентир — 10 минут. Проверить время репетицией.\n\n'+notes.map((n,i)=>(i+1)+'. **'+titles[i]+'.** '+n).join('\n\n')+'\n';
await writeFile(new URL('../docs/SPEAKER_NOTES.md',import.meta.url),text);
