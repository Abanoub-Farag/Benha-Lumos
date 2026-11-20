FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

# Generate Prisma client
RUN npm run db:generate

EXPOSE 5000

CMD ["npm", "run", "dev"]
