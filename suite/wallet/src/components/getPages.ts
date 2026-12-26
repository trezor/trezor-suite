export interface GetPagesProps {
    currentPage: number;
    totalPages: number;
}

export type Page = number | '...';

export const getPages = ({ currentPage: page, totalPages: total }: GetPagesProps): Page[] => {
    if (total <= 0) {
        return [];
    }

    if (total <= 7) {
        return [...Array(total)].map((_, i) => i + 1);
    }

    if (page <= 4) {
        return [1, 2, 3, 4, 5, '...', total];
    }

    if (page >= total - 3) {
        return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
    }

    return [1, '...', page - 1, page, page + 1, '...', total];
};
