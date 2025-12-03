import Dexie from 'dexie';

// Atualizamos o nome do banco de dados para refletir o projeto
export const db = new Dexie('DiarioGracasRodrigoDB');

db.version(1).stores({
  entries: '++id, date, textBencaos, textPedidos, answered'
});

export async function addEntry(bencaos, pedidos, data) {
  await db.entries.add({
    date: data,
    textBencaos: bencaos,
    textPedidos: pedidos,
    answered: false,
    createdAt: new Date()
  });
}