import localForage from "localforage";
import "reflect-metadata";
import { plainToClassFromExist, Expose } from "class-transformer";

export enum Genre {
    Horror = "Horror",
    Fantastic = "Fantastic",
    Thriller = "Thriller",
    Romance = "Romance",
    Fiction = "Fiction"
}

// --- MODELS ---
export abstract class Media {
    @Expose() public identifier: string;
    constructor(
        @Expose() public name: string,
        @Expose() public description: string,
        @Expose() public genre: Genre,
        identifier?: string
    ) {
        this.identifier = identifier || Math.random().toString(36).substr(2, 9);
    }
}

export class Book extends Media {
    constructor(name: string, description: string, genre: Genre, @Expose() public author: string, identifier?: string) {
        super(name, description, genre, identifier);
    }
}

export class Movie extends Media {
    constructor(name: string, description: string, genre: Genre, @Expose() public director: string, identifier?: string) {
        super(name, description, genre, identifier);
    }
}

// --- STORAGE SERVICE ---
export class MediaService<T extends Media> {
    private store: LocalForage;
    constructor(private type: new (...args: any[]) => T, storeName: string) {
        this.store = localForage.createInstance({ name: "MediaMan", storeName });
    }

    async getAll(): Promise<T[]> {
        const items: T[] = [];
        await this.store.iterate((value) => {
            items.push(plainToClassFromExist(new (this.type)() as T, value));
        });
        return items;
    }

    async save(item: T): Promise<void> {
        await this.store.setItem(item.identifier, item);
    }

    async remove(id: string): Promise<void> {
        await this.store.removeItem(id);
    }
}

// --- MAIN APP ---
export class MediaMan {
    private bookService = new MediaService(Book, "books");
    private movieService = new MediaService(Movie, "movies");

    async render() {
        this.renderList("bookList", await this.bookService.getAll(), "Book");
        this.renderList("movieList", await this.movieService.getAll(), "Movie");
    }

    private renderList(elementId: string, items: any[], type: string) {
        const el = document.getElementById(elementId);
        if (!el) return;
        el.innerHTML = items.map(item => `
            <div class="col-md-4 mb-3">
                <div class="card h-100 shadow-sm">
                    <div class="card-body">
                        <h5 class="card-title">${item.name}</h5>
                        <p class="card-text text-muted">${type === 'Book' ? item.author : item.director}</p>
                        <span class="badge badge-info">${item.genre}</span>
                        <p class="mt-2 small">${item.description}</p>
                    </div>
                    <div class="card-footer bg-white border-0">
                        <button class="btn btn-sm btn-outline-danger" onclick="app.deleteItem('${type}', '${item.identifier}')">Delete</button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    async addBook() {
        const name = prompt("Book Title:");
        if (!name) return;
        const author = prompt("Author:");
        const newBook = new Book(name, "A great read.", Genre.Fiction, author || "Unknown");
        await this.bookService.save(newBook);
        this.render();
    }

    async addMovie() {
        const name = prompt("Movie Title:");
        if (!name) return;
        const director = prompt("Director:");
        const newMovie = new Movie(name, "A must-watch.", Genre.Thriller, director || "Unknown");
        await this.movieService.save(newMovie);
        this.render();
    }

    async deleteItem(type: string, id: string) {
        type === "Book" ? await this.bookService.remove(id) : await this.movieService.remove(id);
        this.render();
    }
}

const app = new MediaMan();
(window as any).app = app;
document.addEventListener("DOMContentLoaded", () => app.render());