// IndexedDB em memória para os testes do repositório (jsdom não o traz).
import 'fake-indexeddb/auto'
import { Blob as BlobDoNode } from 'node:buffer'

/**
 * O `Blob` do jsdom não sobrevive ao structured clone do IndexedDB: guardar
 * uma foto e voltar a lê-la devolve um objeto vazio, sem `size` nem bytes —
 * o que faria os testes de backup falhar por causa do ambiente e não da app.
 * O `Blob` do Node sobrevive intacto e traz `arrayBuffer()`, tal como o dos
 * browsers. Nos browsers reais nada disto se aplica.
 */
globalThis.Blob = BlobDoNode as unknown as typeof globalThis.Blob
